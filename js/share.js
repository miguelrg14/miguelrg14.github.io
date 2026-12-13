// The share tools (QR codes, picture cards, vCard, full-screen QR, NFC) in their own
// bundle, js/share.min.js. Pages load it on the first click that needs it
// (js/ui/share-loader.js), so the rest of the site does not download it up front.
import * as card from "./ui/share-card.js";
import { qrSvg } from "./ui/qr.js";

window.ShareTools = { ...card, qrSvg };
