$ErrorActionPreference="Stop"
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$synth=[Windows.Media.SpeechSynthesis.SpeechSynthesizer,Windows.Media.SpeechSynthesis,ContentType=WindowsRuntime]::new()
$synth.Voice=[Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object Language -eq 'tr-TR' | Select-Object -First 1
$method=[System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {$_.Name -eq "AsTask" -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'} | Select-Object -First 1
$fn=$method.MakeGenericMethod([Windows.Media.SpeechSynthesis.SpeechSynthesisStream,Windows.Media.SpeechSynthesis,ContentType=WindowsRuntime])
# Run with Windows PowerShell 5.1 in the repository root, with a Turkish speech pack and ffmpeg.
if (-not $synth.Voice -or $synth.Voice.Language -ne 'tr-TR') {throw 'Install a Turkish speech voice first'}
[Console]::OutputEncoding=[Text.Encoding]::UTF8
$items=(& node_modules/.bin/tsx.cmd scripts/check-bank.ts | ConvertFrom-Json).PSObject.Properties
if($LASTEXITCODE -ne 0){throw 'Cannot read voice bank inventory'}
foreach ($item in $items){
 $synth.Options.SpeakingRate=1.075
 $synth.Options.AudioPitch=if($item.Value[0] -eq 'Emel'){1.04}else{0.99}
 $op=$synth.SynthesizeTextToStreamAsync($item.Value[1])
 $stream=$fn.Invoke($null,@($op)).GetAwaiter().GetResult()
 $inputAudio=[System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($stream)
 $wav=[System.IO.Path]::GetTempFileName()
 $outputAudio=[System.IO.File]::Create($wav)
 $inputAudio.CopyTo($outputAudio)
 $outputAudio.Close()
 $inputAudio.Dispose()
 $stream.Dispose()
 try {
   $dest=Join-Path (Get-Location) ('audio/bank/'+$item.Name+'.mp3')
   & ffmpeg -v error -nostdin -n -i $wav -af atempo=1.10 -b:a 48k -threads 1 ($dest+'.tmp.mp3')
   if($LASTEXITCODE -ne 0){throw 'MP3 encoding failed'}
   Move-Item -LiteralPath ($dest+'.tmp.mp3') -Destination $dest
 } finally {Remove-Item -LiteralPath $wav}
}
$synth.Dispose()


