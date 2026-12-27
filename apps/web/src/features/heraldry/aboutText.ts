import type { LayoutId } from '@vexillographer/flag-core';

/** Draft copy, one short paragraph per layout. Not fact-checked: history is hedged on purpose. */
export const ABOUT_TEXT: Readonly<Record<LayoutId, string>> = {
  'horizontal-triband':
    'Three level stripes, usually of equal height. The Dutch flag is often said to be among the oldest three-color flags still flown. The design is easy to sew, and turning the order around can make it a different country’s flag.',
  'vertical-triband':
    'Three upright stripes, with the first one at the pole. The French tricolor is often described as the model for many later flags. Because the order of the colors does so much of the work, several flags in this family differ only by shade or proportion.',
  bicolor:
    'Two stripes, level or upright. With so few parts, the order matters: Poland is white above red, and Monaco and Indonesia are red above white. Those last two differ mainly in their proportions.',
  'plain-charge':
    'One color with one symbol on it, which heralds call a charge. The simplicity is the point: the shape can usually be recognized from far away. The symbol often sits in the center, though some flags move it a little toward the pole so that it looks centered in the wind.',
  canton:
    'A canton is a box in the upper corner nearest the pole. That corner is often called the place of honor, partly because it is the last part to fray and the easiest to see when the wind drops. Some flags put a symbol there, and others put a whole second flag.',
  'nordic-cross':
    'A cross whose upright sits nearer the pole. Denmark’s flag is generally treated as the model for the family, which includes Sweden, Norway, Finland and Iceland. It is often said that the shift makes the cross look better balanced when the flag flies.',
  'centered-cross':
    'An upright cross whose arms meet in the middle and reach the edges. Heralds simply call it a cross. England’s red cross on white is linked to Saint George, and Georgia adds four smaller crosses in the corners.',
  saltire:
    'A diagonal cross running corner to corner. Scotland links its white saltire to Saint Andrew, and a story often told about its origin is best treated as legend. A saltire also divides the flag into four triangles, which some flags color separately.',
  'hoist-triangle':
    'A triangle with its base along the pole, laid over stripes. It keeps a third color visible even when the free end droops. In heraldic terms the nearest shape is a pile, although a pile is usually longer and thinner.',
  'multi-stripe':
    'Four or more stripes, often repeating or mirrored around the center. Mirrored stripes, as in Thailand, look the same whichever way up the flag is flown. Mauritius uses four stripes in four different colors.',
  quartered:
    'Four rectangles, which heralds call quarterly. In coats of arms, quartering was often used to combine the arms of different families. On flags it is more often a way to balance two or three colors, sometimes with a symbol in some of the quarters.',
  diagonal:
    'One diagonal line divides the flag in two. When the line falls from the top corner by the pole, heralds call it per bend; when it rises from the bottom corner, per bend sinister. Sinister here only means left, seen from behind the shield.',
  bend:
    'A diagonal band from corner to corner, which heralds call a bend. Trinidad and Tobago has a black bend edged in white on red. The thin white edges keep the two dark colors apart, which is what fimbriation is for.',
  pall:
    'A Y shape lying on its side, with its arms reaching the corners by the pole. South Africa’s flag, first flown in 1994, is probably the best-known example. The two arms are often read as separate paths that join and go on as one.',
  border:
    'A frame around the edge, which heralds call a bordure. In coats of arms it was often added to tell branches of a family apart. On a flag the outer edge is the part that wears first, so a border needs mending sooner than most designs.',
  'spanish-fess':
    'Three level stripes with the middle one as tall as the other two together. The name comes from the study of flags and refers to Spain. The larger middle stripe leaves room for an emblem, or simply gives one color more weight.',
  'canadian-pale':
    'Three upright stripes with the middle one as wide as the other two together. The name was coined for the flag of Canada, adopted in 1965, where the extra width makes room for the maple leaf. Heralds have since used the term for other designs.',
  'hoist-band':
    'An upright bar along the pole, with the rest of the flag divided or plain beside it. Madagascar and Benin both set two level stripes against it. The bar stays visible even when the flag hangs limp.',
  'per-saltire':
    'Two crossing diagonals divide the flag into four triangles that meet in the center. Grenada uses this division inside a red border. Jamaica covers the dividing lines with a gold saltire.',
  'diagonal-triband':
    'A diagonal band between two different colors. Tanzania and the Republic of the Congo both use one that rises from the bottom corner by the pole. The slant makes the flag look different from its neighbors even when the colors are shared.',
  chevron:
    'A band bent into a V. In coats of arms a chevron points up, like the rafters of a roof, and it is often said to be named for them. On flags it usually lies on its side and points away from the pole.',
  pile:
    'A wedge that narrows to a point. In heraldry a pile hangs from the top of the shield unless it is said to do otherwise. On flags it more often starts at the pole, as the golden arrowhead of Guyana does.',
  lozenge:
    'A diamond in the center of the flag. Brazil’s yellow lozenge on green is the best-known example. The shape draws the eye to the middle, so it is often used to frame something else.',
  'serrated-hoist-band':
    'A bar at the pole with a zigzag edge, which people who study flags call serrated. Bahrain and Qatar are the usual pair: Bahrain is red with five white points, and Qatar is maroon with nine. Heralds would call the zigzag line indented.',
  checky:
    'A checkerboard of two colors, which heralds call checky. Croatia is known for its red and white checks, although on its national flag they appear inside the coat of arms. Small checks blur at a distance, so larger ones work better on a flag.',
  gyronny:
    'Wedges that meet in the center like slices. In heraldry each wedge is a gyron, and eight is the usual number. North Macedonia and Arizona use a looser version of the idea, with rays spreading from a sun or a star.',
  'stripes-canton':
    'Level stripes with a box in the upper corner by the pole. The flag of the United States is the best-known example, and Liberia’s was modeled on it. The box gives a symbol a calm place to sit, away from the stripes.',
};

export const PLAIN_FIELD_TEXT =
  'One color and nothing else. Hardly any country has chosen this; Libya, which flew plain green for several decades, is the example usually given. Add a shape or a symbol and there will be more to say.';
