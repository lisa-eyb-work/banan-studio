/**
 * A verified subset of the DMC cotton-floss range.
 *
 * DMC does not publish a machine-readable RGB table, so every screen colour is an approximation of
 * dyed cotton; the UI labels them «تقريبي» for exactly that reason. What is *not* approximate is the
 * number and the shade name: each entry below was cross-checked on two independent public charts and
 * kept only when both agreed on the code, the shade name and the value.
 *
 * Source A: https://dmc.crazyartzone.com/ (489 shades, code + name + hex + RGB columns)
 * Source B: https://github.com/adrianj/CrossStitchCreator ... "DMC Cotton Floss converted to RGB
 *           Values.csv" (454 shades, code + description + RGB)
 * Retrieved 2026-12-21. A code that the two sources did not agree on is not in this list at all:
 * a wrong number on a chart is worse than a missing one.
 */
export interface DmcColour {
  /** The DMC shade number as printed on the skein. */
  code: string;
  /** The published English shade name, for matching a physical skein. */
  name: string;
  /** Our own Arabic description of the colour, authored for this app. */
  nameAr: string;
  /** Approximate sRGB value; never presented as exact. */
  hex: string;
}

export const DMC_SOURCE = {
  sourceA: 'https://dmc.crazyartzone.com/',
  sourceB:
    'https://github.com/adrianj/CrossStitchCreator/blob/master/CrossStitchCreator/Resources/DMC%20Cotton%20Floss%20converted%20to%20RGB%20Values.csv',
  retrieved: '2026-12-21',
  rule: 'kept only when both sources agree on the code, the shade name and the colour value',
} as const;

export const DMC: readonly DmcColour[] = [
  { code: 'B5200', name: 'Snow White', nameAr: 'أبيض ثلجي', hex: '#FFFFFF' },
  { code: 'White', name: 'White', nameAr: 'أبيض', hex: '#FCFBF8' },
  { code: 'Ecru', name: 'Ecru', nameAr: 'إيكرو', hex: '#F0EADA' },
  { code: '3865', name: 'Winter White', nameAr: 'أبيض شتوي', hex: '#F9F7F1' },
  { code: '3866', name: 'Mocha Brown Ultra Very Light', nameAr: 'بيج كريمي', hex: '#FAF6F0' },
  { code: '746', name: 'Off White', nameAr: 'أوف وايت', hex: '#FCFCEE' },
  { code: '762', name: 'Pearl Gray Very Light', nameAr: 'رمادي لؤلؤي فاتح', hex: '#ECECEC' },
  { code: '414', name: 'Steel Gray Dark', nameAr: 'رمادي فولاذي', hex: '#8C8C8C' },
  { code: '3799', name: 'Pewter Gray Very Dark', nameAr: 'رمادي بيوتر غامق', hex: '#424242' },
  { code: '310', name: 'Black', nameAr: 'أسود', hex: '#000000' },
  { code: '321', name: 'Red', nameAr: 'أحمر', hex: '#C72B3B' },
  { code: '666', name: 'Bright Red', nameAr: 'أحمر صارخ', hex: '#E31D42' },
  { code: '347', name: 'Salmon Very Dark', nameAr: 'سالمون غامق', hex: '#BF2D2D' },
  { code: '605', name: 'Cranberry Very Light', nameAr: 'توتي فاتح', hex: '#FFC0CD' },
  { code: '3609', name: 'Plum Ultra Light', nameAr: 'برقوقي فاتح', hex: '#F4AED7' },
  { code: '550', name: 'Violet Very Dark', nameAr: 'بنفسجي غامق', hex: '#5C184E' },
  { code: '334', name: 'Baby Blue Medium', nameAr: 'أزرق سماوي', hex: '#739FC1' },
  { code: '820', name: 'Royal Blue Very Dark', nameAr: 'أزرق ملكي غامق', hex: '#0E365C' },
  { code: '996', name: 'Electric Blue Medium', nameAr: 'أزرق كهربي', hex: '#30C2EC' },
  { code: '3843', name: 'Electric Blue', nameAr: 'أزرق كهربي غامق', hex: '#14AAD0' },
  { code: '3846', name: 'Turquoise Bright Light', nameAr: 'تركواز فاتح', hex: '#06E3E6' },
  { code: '907', name: 'Parrot Green Light', nameAr: 'أخضر ببغاوي فاتح', hex: '#C7E666' },
  { code: '703', name: 'Chartreuse', nameAr: 'شارتريز', hex: '#7BB547' },
  { code: '702', name: 'Kelly Green', nameAr: 'أخضر كيلي', hex: '#47A72F' },
  { code: '743', name: 'Yellow Medium', nameAr: 'أصفر متوسط', hex: '#FED376' },
  { code: '742', name: 'Tangerine Light', nameAr: 'يوسفي فاتح', hex: '#FFBF57' },
  { code: '728', name: 'Topaz', nameAr: 'توباز', hex: '#E4B468' },
  { code: '436', name: 'Tan', nameAr: 'تان', hex: '#CB9051' },
  { code: '938', name: 'Coffee Brown Ultra Dark', nameAr: 'بني قهوي غامق', hex: '#361F0E' },
];

const byCode = new Map(DMC.map((colour) => [colour.code.toUpperCase(), colour]));

export function dmcByCode(code: string): DmcColour | undefined {
  return byCode.get(code.trim().toUpperCase());
}
