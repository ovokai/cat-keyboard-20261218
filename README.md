# Deny Everything: The Cat on the Keyboard

[![competition](https://make.fun/badge/u-jackxyz72-deny-everything-the-cat-on-the-keyboard-ffa826e7.svg)](https://make.fun/bounty/u-jackxyz72-deny-everything-the-cat-on-the-keyboard-ffa826e7)
[![rank](https://make.fun/badge/u-jackxyz72-deny-everything-the-cat-on-the-keyboard-ffa826e7/ovokai/cat-keyboard-20261218/rank.svg)](https://make.fun/bounty/u-jackxyz72-deny-everything-the-cat-on-the-keyboard-ffa826e7)
[![reward](https://make.fun/badge/u-jackxyz72-deny-everything-the-cat-on-the-keyboard-ffa826e7/ovokai/cat-keyboard-20261218/reward.svg)](https://make.fun/bounty/u-jackxyz72-deny-everything-the-cat-on-the-keyboard-ffa826e7)

A procedurally rendered 1024x1024 PNG for the make.fun competition
"Deny Everything: The Cat on the Keyboard": an orange tabby caught sitting
on the keyboard, one paw still planted on the glowing keys, the other
raised in denial, wide innocent eyes glancing sideways while the monitor
behind it glows with the gibberish squiggles it just typed.

`main.ts` is zero-dependency TypeScript: a 2x-supersampled rasterizer
(rotated ellipses, capsules, polygons, rounded rectangles with alpha
blending) plus a hand-rolled PNG encoder using `node:zlib`. It writes
`entry.png` into `MAKEFUN_OUTPUT_DIR` when set, otherwise a local
`output/` folder.
