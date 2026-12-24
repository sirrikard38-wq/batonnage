// Iz aplikacije: pozadine kartica, čaše i boje – da je 7 tema na točno sadašnjem izgledu.
import { traziScene } from '../../../../../../../home/user/batonnage/src/components/bg/trazi';
import { podrum } from '../../../../../../../home/user/batonnage/src/components/bg/podrum';
import { vinoScene } from '../../../../../../../home/user/batonnage/src/components/bg/vino';
import { GLASSES, GLASS_BY_ID, heightForVolume } from '../../../../../../../home/user/batonnage/src/data/glasses';
import { lookFromAnswers } from '../../../../../../../home/user/batonnage/src/logic/wineLook';
import { paletteFor, GOLD_PALETTE, C, mix } from '../../../../../../../home/user/batonnage/src/theme';
(globalThis as any).APP = { traziScene, podrum, vinoScene, GLASSES, GLASS_BY_ID, heightForVolume, lookFromAnswers, paletteFor, GOLD_PALETTE, C, mix };
