
const { default: axios } = require('axios');
const QRCode = require('qrcode');
const sharp = require('sharp');

class QrCardService {
    static getTheme(template) {
        const themes = {
            'birthday-01': {
                title: 'FELIZ CUMPLEAÑOS',
                subtitle: 'Hoy celebramos a alguien muy especial',
                accent: '#e7476d',
                background: '#fff2f5',
                text: '#351b24',
                muted: '#856a73',
                frame: '#f2b7c5',
                decorationType: 'birthday',
                eyebrow: 'UN DÍA PARA CELEBRAR'
            },
            'love-01': {
                title: 'LOS LAZOS DEL DESTINO',
                subtitle: 'Hay encuentros que parecen escritos por el destino',
                accent: '#e7476d',
                background: '#fff3f6',
                text: '#351b24',
                muted: '#856a73',
                frame: '#f1c4cf',
                decorationType: 'destiny-ribbons',
                eyebrow: 'HECHO CON CARIÑO'
            },
            'love-02': {
                title: 'UNA HISTORIA DE AMOR',
                subtitle: 'Como un árbol, nuestro amor sigue creciendo',
                accent: '#c83d63',
                background: '#fff5f7',
                text: '#351b24',
                muted: '#856a73',
                frame: '#e8bdc8',
                decorationType: 'tree-of-love',
                eyebrow: 'HECHO CON CARIÑO'
            },
            'love-03': {
                title: 'UNA CARTA PARA TI',
                subtitle: 'Una pequeña sorpresa hecha con cariño',
                accent: '#b83259',
                background: '#fff6f8',
                text: '#351b24',
                muted: '#856a73',
                frame: '#e9b8c6',
                decorationType: 'love-letter',
                eyebrow: 'HECHO CON CARIÑO'
            },
            'anniversary-01': {
                title: 'NUESTRO ANIVERSARIO',
                subtitle: 'Celebremos cada recuerdo y todo lo que nos une',
                accent: '#b76b72',
                background: '#fff8f4',
                text: '#3d292d',
                muted: '#88716f',
                frame: '#dfc2a5',
                decorationType: 'anniversary',
                eyebrow: 'UN RECUERDO PARA SIEMPRE'
            },
            'invitation-01': {
                title: 'TIENES UNA INVITACIÓN',
                subtitle: 'Hay un momento especial esperando por ti',
                accent: '#b08a4a',
                background: '#fbf8f0',
                text: '#30291f',
                muted: '#82755f',
                frame: '#e4d3ac',
                decorationType: 'invitation',
                eyebrow: 'UNA INVITACIÓN ESPECIAL'
            },
            'friendship-01': {
                title: 'PARA UN GRAN AMIGO',
                subtitle: 'Las mejores historias se comparten con amigos',
                accent: '#5c8d9e',
                background: '#f2f9fa',
                text: '#25373c',
                muted: '#6d858b',
                frame: '#b9d6dc',
                decorationType: 'friendship',
                eyebrow: 'HECHO CON CARIÑO'
            }
        };

        return themes[template] || {
            title: 'TIENES UNA SORPRESA',
            subtitle: 'He preparado algo especial para ti',
            accent: '#e7476d',
            background: '#fff7f9',
            text: '#351b24',
            muted: '#856a73',
            frame: '#f1c4cf',
            decorationType: 'default',
            eyebrow: 'HECHO CON CARIÑO'
        };
    }

    static escapeXml(value) {
        return String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&apos;');
    }

    static buildArtwork(type, accent) {
        const art = {
            birthday: `

                  <path d="M48 10
                        C35 22 32 35 48 53
                        C64 35 61 22 48 10Z"
                        fill="#f7e5c3"
                        stroke="#d6ad63"
                        stroke-width="1.5"/>

                  <path d="M48 53 L45 67
                        M45 67 L41 62
                        M45 67 L49 62"
                        fill="none"
                        stroke="#d6ad63"
                        stroke-width="1.2"/>

                  <path d="M352 8
                        C339 20 336 34 352 51
                        C368 34 365 20 352 8Z"
                        fill="#f7e5c3"
                        stroke="#d6ad63"
                        stroke-width="1.5"/>

                  <path d="M352 51 L355 66
                        M355 66 L351 61
                        M355 66 L359 61"
                        fill="none"
                        stroke="#d6ad63"
                        stroke-width="1.2"/>

                  <g transform="translate(165 19)">

                        <path d="M-12 69
                              Q35 75 82 69
                              L76 73
                              Q35 78 -6 73Z"
                              fill="#e8dfd2"
                              stroke="#bda77e"
                              stroke-width="1"/>

                        <path d="M5 48
                              Q35 44 65 48
                              L62 65
                              Q35 69 8 65Z"
                              fill="#f4eadc"
                              stroke="#bda77e"
                              stroke-width="1.2"/>

                        <path d="M3 48
                              Q35 40 67 48
                              Q65 53 58 52
                              Q50 58 43 52
                              Q35 58 27 52
                              Q18 57 10 52
                              Q5 53 3 48Z"
                              fill="#fffaf2"
                              stroke="#bda77e"
                              stroke-width="1"/>

                        <path d="M14 30
                              Q35 26 56 30
                              L54 43
                              Q35 46 16 43Z"
                              fill="#e8dfd2"
                              stroke="#bda77e"
                              stroke-width="1.2"/>

                        <path d="M12 30
                              Q35 23 58 30
                              Q56 34 51 34
                              Q45 38 40 34
                              Q35 38 29 34
                              Q22 38 17 34
                              Q13 34 12 30Z"
                              fill="#fffaf2"
                              stroke="#bda77e"
                              stroke-width="1"/>

                        <g fill="#c6a568">
                              <circle cx="23" cy="40" r="1"/>
                              <circle cx="35" cy="40" r="1"/>
                              <circle cx="47" cy="40" r="1"/>
                              <circle cx="19" cy="58" r="1"/>
                              <circle cx="35" cy="60" r="1"/>
                              <circle cx="51" cy="58" r="1"/>
                        </g>

                        <rect x="32.5" y="12"
                              width="5" height="11"
                              rx="1.5"
                              fill="#c6a568"/>

                        <path d="M35 0
                              C29 7 30 12 35 15
                              C40 11 41 6 35 0Z"
                              fill="#d9a441"/>

                        <path d="M35 5
                              C33 8 34 10 35 11
                              C37 9 36 7 35 5Z"
                              fill="#fff2ce"/>

                  </g>

                  <g fill="#d6ad63" opacity=".75">
                        <path d="M90 12 L92 17 L97 19 L92 21 L90 26 L88 21 L83 19 L88 17Z"/>
                        <path d="M120 30 L122 34 L126 36 L122 38 L120 42 L118 38 L114 36 L118 34Z"/>
                        <path d="M280 12 L282 17 L287 19 L282 21 L280 26 L278 21 L273 19 L278 17Z"/>
                        <path d="M310 30 L312 34 L316 36 L312 38 L310 42 L308 38 L304 36 L308 34Z"/>
                  </g>

                  <g fill="#d6ad63" opacity=".9">
                        <path d="M145 20 L147 24 L151 26 L147 28 L145 32 L143 28 L139 26 L143 24Z"/>
                        <path d="M255 20 L257 24 L261 26 L257 28 L255 32 L253 28 L249 26 L253 24Z"/>
                  </g>
            `,
            'destiny-ribbons': `
                  <path d="M15 20 C95 -8 110 105 200 50"
                        fill="none"
                        stroke="#e7a0b4"
                        stroke-width="7"
                        stroke-linecap="round"
                  />
                  <path d="M15 75 C95 105 120 -5 200 50"
                        fill="none"
                        stroke="${accent}"
                        stroke-width="4"
                        stroke-linecap="round"
                  />
                  <g transform="translate(400 0) scale(-1 1)">
                        <path d="M15 20 C95 -8 110 105 200 50"
                              fill="none"
                              stroke="#e7a0b4"
                              stroke-width="7"
                              stroke-linecap="round"
                        />
                        <path d="M15 75 C95 105 120 -5 200 50"
                              fill="none"
                              stroke="${accent}"
                              stroke-width="4"
                              stroke-linecap="round"
                        />
                  </g>
                  <path d="M200 38 C180 20 162 44 200 69 C238 44 220 20 200 38Z"
                        fill="${accent}"
                  />
            `,
            'tree-of-love': `
                  <defs>

                        <radialGradient id="heartGlow">
                              <stop offset="0%" stop-color="#ff9dbd"/>
                              <stop offset="70%" stop-color="#ef477b"/>
                              <stop offset="100%" stop-color="#c92d60"/>
                        </radialGradient>

                        <linearGradient id="treeTrunk"
                                          x1="0" y1="0"
                                          x2="1" y2="0">
                              <stop offset="0%" stop-color="#75452f"/>
                              <stop offset="45%" stop-color="#b17a57"/>
                              <stop offset="100%" stop-color="#68402d"/>
                        </linearGradient>

                        <filter id="softGlow">
                              <feGaussianBlur stdDeviation="2.5"/>
                        </filter>

                        <path id="leafHeart"
                              d="M0 0
                              C-10 -12 -23 -4 -18 8
                              C-14 17 0 26 0 26
                              C0 26 14 17 18 8
                              C23 -4 10 -12 0 0Z"/>

                  </defs>

                  <ellipse cx="200" cy="37"
                              rx="78" ry="30"
                              fill="#f75c91"
                              opacity=".12"
                              filter="url(#softGlow)"/>

                  <path d="M196 104
                              C202 84 198 70 200 53
                              C198 39 186 27 174 20
                              M200 56
                              C213 42 227 30 240 20
                              M198 73
                              C181 62 168 52 155 40
                              M201 81
                              C218 68 232 57 248 45"
                        fill="none"
                        stroke="url(#treeTrunk)"
                        stroke-width="5"
                        stroke-linecap="round"
                        stroke-linejoin="round"/>

                  <g fill="none"
                        stroke="#956246"
                        stroke-width="2.5"
                        stroke-linecap="round">

                        <path d="M174 20 L157 16 M174 20 L181 8"/>
                        <path d="M240 20 L251 13 M240 20 L235 8"/>
                        <path d="M155 40 L142 35 M155 40 L150 28"/>
                        <path d="M248 45 L262 38 M248 45 L253 32"/>
                        <path d="M200 53 L200 31"/>

                  </g>

                  <g>

                        <use href="#leafHeart"
                              transform="translate(155 15) scale(.42)"
                              fill="#ef477b"/>

                        <use href="#leafHeart"
                              transform="translate(180 5) scale(.48)"
                              fill="#f56a99"/>

                        <use href="#leafHeart"
                              transform="translate(205 3) scale(.44)"
                              fill="#e93e78"/>

                        <use href="#leafHeart"
                              transform="translate(235 7) scale(.46)"
                              fill="#ff8eae"/>

                        <use href="#leafHeart"
                              transform="translate(253 18) scale(.38)"
                              fill="#e94378"/>


                        <use href="#leafHeart"
                              transform="translate(140 30) scale(.44)"
                              fill="#ff8eae"/>

                        <use href="#leafHeart"
                              transform="translate(165 27) scale(.52)"
                              fill="#e94378"/>

                        <use href="#leafHeart"
                              transform="translate(190 23) scale(.48)"
                              fill="#f75c91"/>

                        <use href="#leafHeart"
                              transform="translate(218 24) scale(.53)"
                              fill="#d9326c"/>

                        <use href="#leafHeart"
                              transform="translate(242 31) scale(.48)"
                              fill="#f56a99"/>

                        <use href="#leafHeart"
                              transform="translate(263 34) scale(.40)"
                              fill="#e94378"/>


                        <use href="#leafHeart"
                              transform="translate(160 45) scale(.40)"
                              fill="#d9326c"/>

                        <use href="#leafHeart"
                              transform="translate(185 42) scale(.48)"
                              fill="#ff8eae"/>

                        <use href="#leafHeart"
                              transform="translate(215 43) scale(.45)"
                              fill="#ef477b"/>

                        <use href="#leafHeart"
                              transform="translate(240 48) scale(.42)"
                              fill="#d9326c"/>

                  </g>

                  <path d="M200 48
                              C184 33 172 49 200 70
                              C228 49 216 33 200 48Z"
                        fill="#d8326c"
                        stroke="#ff8eae"
                        stroke-width="1"/>

                  <g fill="#f7b95b">

                        <path d="M126 25 L129 31 L135 34 L129 37 L126 43
                              L123 37 L117 34 L123 31Z"/>

                        <path d="M275 22 L278 28 L284 31 L278 34 L275 40
                              L272 34 L266 31 L272 28Z"/>

                        <circle cx="145" cy="55" r="2"/>
                        <circle cx="256" cy="57" r="2"/>

                  </g>
            `,
            'love-letter': `
                <path d="M154 16 H246 V79 H154Z"
                      fill="#fff" stroke="${accent}" stroke-width="2"/>
                <path d="M154 17 L200 54 L246 17"
                      fill="none" stroke="#e7a6b8" stroke-width="2"/>
                <path d="M200 43 C184 28 174 47 200 64 C226 47 216 28 200 43Z"
                      fill="${accent}"/>
                <path d="M85 48 C100 30 115 30 130 48
                         M270 48 C285 30 300 30 315 48"
                      fill="none" stroke="#e7a6b8" stroke-width="2"
                      stroke-dasharray="3 5"/>
                <path d="M100 20 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3Z
                         M300 65 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3Z"
                      fill="${accent}"/>
            `,
            anniversary: `
                <circle cx="185" cy="48" r="27"
                        fill="none" stroke="#d6b36f" stroke-width="5"/>
                <circle cx="215" cy="48" r="27"
                        fill="none" stroke="${accent}" stroke-width="5"/>
                <path d="M200 39 C184 24 175 43 200 61 C225 43 216 24 200 39Z"
                      fill="${accent}"/>
                <path d="M90 78 Q120 40 150 78 M250 78 Q280 40 310 78"
                      fill="none" stroke="#c7a99a" stroke-width="2"/>
                <g fill="#d6b36f">
                    <circle cx="115" cy="43" r="3"/>
                    <circle cx="285" cy="43" r="3"/>
                    <path d="M90 25 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3Z
                             M310 25 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3Z"/>
                </g>
            `,
            invitation: `
                <path d="M135 17 H265 V82 H135Z"
                      fill="#fffdf8" stroke="#c7a66a" stroke-width="2"/>
                <path d="M145 27 H255 V72 H145Z"
                      fill="none" stroke="#e5d4ad"/>
                <path d="M200 40 C184 25 175 44 200 62 C225 44 216 25 200 40Z"
                      fill="#b08a4a"/>
                <path d="M110 20 Q85 40 110 60 M290 20 Q315 40 290 60"
                      fill="none" stroke="#c7a66a" stroke-width="2"/>
                <path d="M100 20 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3Z
                         M300 60 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3Z"
                      fill="#c7a66a"/>
            `,
            friendship: `
                <path d="M75 60 C120 10 155 90 200 45 S280 10 325 60"
                      fill="none" stroke="#a5cbd2" stroke-width="2"
                      stroke-dasharray="4 6"/>
                <g fill="#5c8d9e">
                    <path d="M100 18 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4Z"/>
                    <path d="M300 18 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4Z"/>
                    <path d="M200 20 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4Z"/>
                </g>
                <circle cx="155" cy="54" r="8" fill="#b6d9df" stroke="#5c8d9e"/>
                <circle cx="245" cy="54" r="8" fill="#b6d9df" stroke="#5c8d9e"/>
                <path d="M200 44 C184 28 174 47 200 65 C226 47 216 28 200 44Z"
                      fill="#5c8d9e"/>
            `,
            default: `
                <path d="M200 30 C180 10 160 35 200 65 C240 35 220 10 200 30Z"
                      fill="${accent}"/>
                <path d="M90 40 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4Z
                         M310 40 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4Z"
                      fill="${accent}" opacity=".65"/>
            `
        };

        return art[type] || art.default;
    }

      static async generateCard(publicUrl, template) {
            
            const theme = this.getTheme(template);

            const qrDataUrl = await QRCode.toDataURL(publicUrl, {
                  errorCorrectionLevel: 'H',
                  margin: 3,
                  width: 206,
                  color: {
                  dark: '#000000',
                  light: '#ffffff'
                  }
            });

            const qrHref = this.escapeXml(qrDataUrl);
            const artwork = this.buildArtwork(
                  theme.decorationType,
                  theme.accent
            );

            const title = this.escapeXml(theme.title);
            const subtitle = this.escapeXml(theme.subtitle);
            const eyebrow = this.escapeXml(theme.eyebrow);

            const logoHref = 'https://pub-e3575f56ee634d70b9e3c257131b95f6.r2.dev/logo/tusorpresa-digital-logo-vertical.webp';

            const response = await axios.get(logoHref, {
                  responseType: 'arraybuffer',
                  timeout: 10000
            });

            const logoBuffer = await sharp(Buffer.from(response.data)).png().toBuffer();

            const logoBase64 = logoBuffer.toString('base64');

            const logoDataUri = `data:image/png;base64,${logoBase64}`;

            const svg = `
            <svg xmlns="http://www.w3.org/2000/svg"
                  xmlns:xlink="http://www.w3.org/1999/xlink"
                  width="400" height="500" viewBox="0 0 400 500">

                  <defs>
                        <clipPath id="cardClip">
                              <rect x="0.5" y="0.5" width="399" height="499" rx="24"/>
                        </clipPath>
                  </defs>

                  <g clip-path="url(#cardClip)">
                        <rect width="400" height="500" fill="#ffffff"/>

                        <circle cx="10"
                                cy="-2"
                                r="70"
                                fill="${theme.background}"
                                opacity=".85"
                        />

                        <circle cx="395"
                                cy="505"
                                r="70"
                                fill="${theme.background}"
                                opacity=".85"
                        />

                        <rect x="8" y="0" width="5" height="500"
                              fill="${theme.frame}" opacity=".22"/>
                        <rect x="387" y="0" width="5" height="500"
                              fill="${theme.frame}" opacity=".22"/>

                        <rect x="0.5" y="0.5" width="399" height="499"
                              rx="24" fill="none"
                              stroke="${theme.frame}" stroke-width="1"/>

                        <svg x="23"
                             y="23"
                             width="354"
                             height="72"
                             viewBox="0 0 400 100"
                             preserveAspectRatio="xMidYMid meet">
                             ${artwork}
                        </svg>

                        <text x="200" y="104"
                              text-anchor="middle"
                              font-family="Arial, sans-serif"
                              font-size="9"
                              font-weight="700"
                              letter-spacing="1.6"
                              fill="${theme.accent}">
                              ${eyebrow}
                        </text>

                        <text x="200" y="128"
                              text-anchor="middle"
                              font-family="Georgia, 'Times New Roman', serif"
                              font-size="23"
                              font-weight="700"
                              fill="${theme.text}">
                              ${title}
                        </text>

                        <text x="200" y="153"
                              text-anchor="middle"
                              font-family="Georgia, 'Times New Roman', serif"
                              font-size="11"
                              fill="${theme.muted}">
                              ${subtitle}
                        </text>

                        <rect x="164"
                              y="185"
                              width="72"
                              height="2"
                              fill="${theme.frame}"
                        />

                        <rect x="23"
                              y="199"
                              width="354"
                              height="232"
                              rx="15"
                              fill="#ffffff"
                              stroke="${theme.frame}"
                              stroke-width="1"
                        />

                        <image href="${qrHref}"
                               xlink:href="${qrHref}"
                               x="97"
                               y="207"
                               width="206"
                               height="206"
                               preserveAspectRatio="xMidYMid meet"
                        />

                        <text x="200" y="448"
                              text-anchor="middle"
                              font-family="Georgia, 'Times New Roman', serif"
                              font-size="12"
                              font-weight="700"
                              fill="${theme.accent}">
                              Escanea para descubrir
                        </text>

                        <image href="${logoDataUri}"
                               xlink:href="${logoDataUri}"
                               x="130"
                               y="446"
                               width="140"
                               height="40"
                               preserveAspectRatio="xMidYMid meet"
                        />
                  </g>
            </svg>`;

            return sharp(Buffer.from(svg))
                  .resize(1200, 1500)
                  .png()
                  .toBuffer();
      }
}

module.exports = QrCardService;
