// verify-ig-reach.ts — ig-reach-check ayrıştırıcısının testleri (ağ yok)
//   npm run verify:reach
import assert from "node:assert/strict";
import { formatLine, nonFollowerShare, parseFollowTypeReach } from "./ig-reach-check";

// Graph API'nin total_value + follow_type biçimi
const ok = {
  data: [
    {
      name: "reach",
      period: "day",
      total_value: {
        value: 1200,
        breakdowns: [
          {
            dimension_keys: ["follow_type"],
            results: [
              { dimension_values: ["FOLLOWER"], value: 1000 },
              { dimension_values: ["NON_FOLLOWER"], value: 250 },
            ],
          },
        ],
      },
    },
  ],
};
const s = parseFollowTypeReach(ok);
assert.deepEqual(s, { total: 1200, follower: 1000, nonFollower: 250 });
assert.equal(nonFollowerShare(s), 0.2);
assert.match(formatLine("Son 7 gün", s, 480), /takipçi dışı 250 \(%20\) · takipçi sayısı 480/);

// Kırılım yoksa / boş yanıt: çökmez, "?" yazar
const none = parseFollowTypeReach({ data: [{ name: "reach", total_value: { value: 90 } }] });
assert.deepEqual(none, { total: 90, follower: null, nonFollower: null });
assert.equal(nonFollowerShare(none), null);
assert.match(formatLine("x", parseFollowTypeReach({}), null), /erişim \? .*\(\?\) · takipçi sayısı \?/);

// Sıfır erişim: pay tanımsız
assert.equal(nonFollowerShare({ total: 0, follower: 0, nonFollower: 0 }), null);

console.log("verify-ig-reach: OK");
