import { DiceMaterial } from '../../dice-so-nice/api.js';

export class PocketCoinHoard {
    static VERTEX_DECLARATIONS = /* glsl */`
        varying vec3 vDsnHoardPosition;
        varying vec3 vDsnHoardRay;`;

    static FRAGMENT_DECLARATIONS = /* glsl */`
        uniform vec3 dsnHoardGold;
        uniform vec3 dsnHoardAccent;
        uniform vec3 dsnHoardCopper;
        uniform float dsnHoardSpecularity;
        uniform float dsnHoardReaction;
        uniform float dsnHoardTime;

        varying vec3 vDsnHoardPosition;
        varying vec3 vDsnHoardRay;

        float dsnHoardHash( vec2 p ) {
            return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 );
        }

        float dsnHoardSparkles( vec2 p, float time ) {
            vec2 grid = p * 24.0;
            vec2 cell = floor( grid );
            vec2 local = fract( grid ) - 0.5;
            float seed = dsnHoardHash( cell );
            vec2 offset = vec2(
                dsnHoardHash( cell + vec2( 13.7, 7.1 ) ),
                dsnHoardHash( cell + vec2( 5.3, 19.9 ) )
            ) * 0.65 - 0.325;
            vec2 delta = local - offset;
            float point = 1.0 - smoothstep( 0.015, 0.10, length( delta ) );
            float rays = 1.0 - smoothstep( 0.008, 0.035, min( abs( delta.x ), abs( delta.y ) ) );
            float twinkle = 0.25 + 0.75 * ( 0.5 + 0.5 * sin( time * 7.0 + seed * 6.28318 ) );

            return step( 0.86, seed ) * max( point, rays * 0.32 ) * twinkle;
        }

        float dsnHoardCoin( vec3 p, vec3 center, float radius, float halfHeight ) {
            vec3 q = p - center;
            vec2 d = vec2( length( q.xz ) - radius, abs( q.y ) - halfHeight );
            return min( max( d.x, d.y ), 0.0 ) + length( max( d, 0.0 ) ) - 0.006;
        }

        float dsnHoardMap( vec3 p, out vec3 closestCenter ) {
            float distanceToHoard = 1.0;
            closestCenter = vec3( 0.0 );

            for ( int i = 0; i < 9; i++ ) {
                vec3 center = vec3(
                    ( float( i % 3 ) - 1.0 ) * 0.22,
                    -0.34,
                    ( float( i / 3 ) - 1.0 ) * 0.22
                );
                float coin = dsnHoardCoin( p, center, 0.17, 0.028 );
                if ( coin < distanceToHoard ) {
                    distanceToHoard = coin;
                    closestCenter = center;
                }
            }

            for ( int i = 0; i < 4; i++ ) {
                vec3 center = vec3(
                    ( float( i % 2 ) - 0.5 ) * 0.20,
                    -0.265,
                    ( float( i / 2 ) - 0.5 ) * 0.20
                );
                float coin = dsnHoardCoin( p, center, 0.16, 0.028 );
                if ( coin < distanceToHoard ) {
                    distanceToHoard = coin;
                    closestCenter = center;
                }
            }

            for ( int i = 0; i < 2; i++ ) {
                vec3 center = vec3( ( float( i ) - 0.5 ) * 0.16, -0.19, 0.0 );
                float coin = dsnHoardCoin( p, center, 0.16, 0.028 );
                if ( coin < distanceToHoard ) {
                    distanceToHoard = coin;
                    closestCenter = center;
                }
            }

            vec3 topCenter = vec3( 0.0, -0.115, 0.0 );
            float topCoin = dsnHoardCoin( p, topCenter, 0.16, 0.028 );
            if ( topCoin < distanceToHoard ) {
                distanceToHoard = topCoin;
                closestCenter = topCenter;
            }

            return distanceToHoard;
        }

        vec3 dsnHoardNormal( vec3 p ) {
            const float e = 0.0015;
            vec3 ignored;
            return normalize( vec3(
                dsnHoardMap( p + vec3( e, 0.0, 0.0 ), ignored )
                    - dsnHoardMap( p - vec3( e, 0.0, 0.0 ), ignored ),
                dsnHoardMap( p + vec3( 0.0, e, 0.0 ), ignored )
                    - dsnHoardMap( p - vec3( 0.0, e, 0.0 ), ignored ),
                dsnHoardMap( p + vec3( 0.0, 0.0, e ), ignored )
                    - dsnHoardMap( p - vec3( 0.0, 0.0, e ), ignored )
            ) );
        }

        vec3 dsnHoard() {
            vec3 origin = vDsnHoardPosition / diceSize() * 1.068;
            vec3 ray = normalize( vDsnHoardRay );

            float b = dot( origin, ray );
            float h = b * b - dot( origin, origin ) + 0.62 * 0.62;
            if ( h < 0.0 ) return vec3( 0.0 );

            float t = max( -b - sqrt( h ), 0.0 );
            float end = -b + sqrt( h );
            vec3 hit = vec3( 0.0 );
            vec3 coinCenter = vec3( 0.0 );
            bool found = false;

            for ( int i = 0; i < 72; i++ ) {
                if ( t > end ) break;

                vec3 p = origin + ray * t;
                float d = dsnHoardMap( p, coinCenter );

                if ( d < 0.0015 ) {
                    hit = p;
                    found = true;
                    break;
                }

                t += max( d * 0.8, 0.0008 );
            }

            if ( ! found ) return vec3( 0.0 );

            vec3 normal = dsnHoardNormal( hit );
            vec3 lightDirection = normalize( vec3( 0.4, 0.7, 1.0 ) );
            float diffuse = max( dot( normal, lightDirection ), 0.0 );
            float rim = pow( 1.0 - max( dot( normal, -ray ), 0.0 ), 2.0 );

            vec2 facePosition = hit.xz - coinCenter.xz;
            float faceRadius = length( facePosition ) / 0.16;
            float face = smoothstep( 0.45, 0.82, abs( normal.y ) );
            float outerRing = 1.0 - smoothstep( 0.025, 0.045, abs( faceRadius - 0.82 ) );
            float innerRing = 1.0 - smoothstep( 0.018, 0.035, abs( faceRadius - 0.58 ) );
            float angle = atan( facePosition.y, facePosition.x );
            float crest = 0.5 + 0.5 * cos( angle * 8.0 );
            float emblem = ( 1.0 - smoothstep( 0.12, 0.20, faceRadius ) ) * crest;

            float copper = 1.0 - step( 0.5, abs( dsnHoardReaction - 1.0 ) );
            float jackpot = step( 1.5, dsnHoardReaction );
            vec3 gold = mix( dsnHoardGold, dsnHoardCopper, copper );
            vec3 accent = mix( dsnHoardAccent, dsnHoardCopper * 1.35, copper );
            vec3 coinColor = gold;
            coinColor = mix( coinColor, accent, face * (
                outerRing * 0.62 + innerRing * 0.36 + emblem * 0.48
            ) );

            float edgeRidges = 0.5 + 0.5 * cos( ( hit.y - coinCenter.y ) * 520.0 );
            coinColor *= mix( 0.9 + edgeRidges * 0.1, 1.0, face );

            float specular = pow(
                max( dot( reflect( -lightDirection, normal ), -ray ), 0.0 ),
                mix( 5.0, 72.0, dsnHoardSpecularity )
            ) * dsnHoardSpecularity;
            float sparkles = dsnHoardSparkles( facePosition, dsnHoardTime ) * face * jackpot;
            vec3 highlight = accent * specular * 1.25
                + vec3( 1.0, 0.96, 0.72 ) * sparkles * 2.5;

            return coinColor * ( 0.22 + 0.78 * diffuse )
                + highlight
                + dsnHoardAccent * rim * 0.3;
        }`;

    static create() {
        const material = new DiceMaterial(
            "taxicrabb-dice.pocket_coin_hoard",
            "Pocket Coin Hoard",
            "Taxicrabb Dice"
        )
            .setBase("physical", {
                metalness: 0.75,
                roughness: 0.2,
                clearcoat: 0.8,
                clearcoatRoughness: 0.08
            })
            .setFallback("glass")
            .setAnimated()
            .setWeight(2);

        material.addSettingColor({
            id: "goldColor",
            name: "Gold color",
            defaultValue: "#d99b24",
            uniform: "dsnHoardGold"
        });
        material.addSettingColor({
            id: "accentColor",
            name: "Coin detail color",
            defaultValue: "#ffe27a",
            uniform: "dsnHoardAccent"
        });
        material.addSettingColor({
            id: "copperColor",
            name: "Copper color",
            defaultValue: "#b87333",
            uniform: "dsnHoardCopper"
        });
        material.addSettingRange({
            id: "specularity",
            name: "Specularity",
            defaultValue: 0.7,
            min: 0,
            max: 1,
            step: 0.05,
            uniform: "dsnHoardSpecularity"
        });

        material.registerBeforeShaderCompileCallback((shader, diceMaterial) => {
            const reaction = { value: 0 };
            diceMaterial.userData.dsnHoardReactionUniform = reaction;
            shader.uniforms.dsnHoardReaction = reaction;
            shader.uniforms.dsnHoardTime = game.dice3d.uniforms.time;

            shader.vertexShader = shader.vertexShader
                .replace("#include <common>", `#include <common>${PocketCoinHoard.VERTEX_DECLARATIONS}`)
                .replace("#include <begin_vertex>", /* glsl */`#include <begin_vertex>
                    vDsnHoardPosition = position;`)
                .replace("#include <project_vertex>", /* glsl */`#include <project_vertex>
                    vDsnHoardRay = transpose( mat3( modelViewMatrix ) ) * mvPosition.xyz;`);

            shader.fragmentShader = shader.fragmentShader
                .replace("#include <common>", `#include <common>
                    ${PocketCoinHoard.FRAGMENT_DECLARATIONS}`)
                .replace("#include <map_fragment>", /* glsl */`#include <map_fragment>
                    float dsnHoardOnLabel = smoothstep( -0.05, 0.05, diceLabelOutline() );
                    diffuseColor.rgb = mix( diffuseColor.rgb * 0.18, diffuseColor.rgb, dsnHoardOnLabel );`)
                .replace("#include <emissivemap_fragment>", /* glsl */`#include <emissivemap_fragment>
                    if ( ! diceGlowPass() ) {
                        totalEmissiveRadiance += dsnHoard() * ( 1.0 - dsnHoardOnLabel );
                    }`);
        });

        const resultEvent = DiceMaterial.DICE_EVENT_TYPE?.RESULT;
        if (typeof material.on === "function" && resultEvent !== undefined) {
            material.on(resultEvent, ({ dice }) => {
                const result = Number(dice.forcedResult);
                dice.userData.dsnHoardReaction = result === 1 ? 1 : result === 20 ? 2 : 0;

                const previousOnBeforeRender = dice.onBeforeRender;
                dice.onBeforeRender = function (...args) {
                    if (typeof previousOnBeforeRender === "function") {
                        previousOnBeforeRender.apply(this, args);
                    }

                    const reaction = args[4]?.userData?.dsnHoardReactionUniform;
                    if (reaction) reaction.value = this.userData.dsnHoardReaction;
                };
            });
        } else {
            console.warn("Dice So Nice! material result events are unavailable; Pocket Coin Hoard will load without roll reactions.");
        }

        return material;
    }
}
