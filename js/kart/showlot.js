// Go-kart test: the cars of the stadium show (show.js), and the one that broke down on the way to it. They are wrecks like all the others (junk.js):
// this is only the list. In PLEASE DRINK AGAIN none of them are anywhere. In I MUST MONSTER TRUCK! DIOKO-KRUSHER stands in the parking lot,
// out of order, and the rest wait out of sight until a show puts them on the floor.
const AWAY = -9999, out = { x: 0, z: AWAY, yaw: 0 };
// where it gave up: at the edge of the lot, crooked, its face to the road down the hill
export const SPOT = { x: 62.8, z: -333.2, yaw: 0.62 };
// (own: somebody else draws it, krusher.js. S: how big it is to drive into, on to and over, different from the car whose manners it has)
export const krusher = { type: 'pvan', own: true, paint: '#ee1290', S: { HL: 2.7, HW: 1.5, belt: 1.5, roof: 2.72, z1: 2.5, r1: 2.3, r0: -2.4, z0: -2.55, yF: 2.0, yR: 2.3, heavy: 0.62, step: 0.5 }, ...out };
// what a show has to flatten. (spare: nobody puts these back anywhere but away)
const many = (n, type) => Array.from({ length: n }, (_, k) => ({ type, spare: true, show2: true, paint: k, ...out }));
export const floor = [...many(8, 'sedan'), ...many(7, 'hatch'), ...many(6, 'wagon'), ...many(6, 'pickup'), ...many(5, 'pvan'), ...many(4, 'dvan'), ...many(2, 'bus'), ...many(2, 'rv')];
