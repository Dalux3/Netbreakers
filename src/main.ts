import { GAME_TITLE } from './config';
import { PlatformSDK } from './platform/PlatformSDK';

void PlatformSDK.init();
document.title = GAME_TITLE;
