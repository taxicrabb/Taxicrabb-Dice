import { DiceMaterial } from '../../dice-so-nice/api.js';

export class MagicRunes {
    static VERTEX_DECLARATIONS = /* glsl */`
        varying vec3 vDsnMagicRunesPosition;
        varying vec3 vDsnMagicRunesRay;
        varying vec3 vDsnMagicRunesWorldUp;`;

    static FRAGMENT_DECLARATIONS = /* glsl */`
        uniform vec3 dsnMagicRunesRim;
        uniform vec3 dsnMagicRunesCore;
        uniform float dsnMagicRunesBrightness;
        uniform float dsnMagicRunesStars;
        uniform float dsnMagicRunesRotationX;
        uniform float dsnMagicRunesRotationY;
        uniform float dsnMagicRunesRotationZ;
        uniform float dsnMagicRunesRandomPlacement;
        uniform float dsnMagicRunesParticleScatter;
        uniform float dsnMagicRunesScaleVariation;
        uniform float dsnMagicRunesHueVariation;
        uniform float dsnMagicRunesHueScale;
        uniform float dsnMagicRunesTime;

        varying vec3 vDsnMagicRunesPosition;
        varying vec3 vDsnMagicRunesRay;
        varying vec3 vDsnMagicRunesWorldUp;

        float dsnMagicRunesHash( vec2 p ) {
            return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 );
        }

        vec3 dsnMagicRunesHueShift( vec3 color, float seed ) {
            float angle = dsnMagicRunesHueVariation * dsnMagicRunesHueScale * 0.6283185
                * ( seed - 0.5 );
            float c = cos( angle );
            float s = sin( angle );
            vec3 yuv = vec3(
                dot( color, vec3( 0.299, 0.587, 0.114 ) ),
                dot( color, vec3( 0.596, -0.274, -0.322 ) ),
                dot( color, vec3( 0.211, -0.523, 0.312 ) )
            );
            float i = yuv.y * c - yuv.z * s;
            float q = yuv.y * s + yuv.z * c;
            vec3 shifted = vec3(
                yuv.x + 0.956 * i + 0.621 * q,
                yuv.x - 0.272 * i - 0.647 * q,
                yuv.x - 1.106 * i + 1.703 * q
            );
            return clamp( shifted, 0.0, 1.0 );
        }

        vec3 dsnMagicRunesRotate( vec3 p ) {
            vec3 angle = radians( vec3(
                dsnMagicRunesRotationX,
                dsnMagicRunesRotationY,
                dsnMagicRunesRotationZ
            ) );
            float cx = cos( angle.x );
            float sx = sin( angle.x );
            float cy = cos( angle.y );
            float sy = sin( angle.y );
            float cz = cos( angle.z );
            float sz = sin( angle.z );

            p = vec3( p.x, cx * p.y - sx * p.z, sx * p.y + cx * p.z );
            p = vec3( cy * p.x + sy * p.z, p.y, -sy * p.x + cy * p.z );
            return vec3( cz * p.x - sz * p.y, sz * p.x + cz * p.y, p.z );
        }

        float dsnMagicRunesSegment( vec2 p, vec2 a, vec2 b ) {
            vec2 pa = p - a;
            vec2 ba = b - a;
            float h = clamp( dot( pa, ba ) / dot( ba, ba ), 0.0, 1.0 );
            return length( pa - ba * h );
        }

        float dsnMagicRunesGlyph( vec2 p, float variant ) {
            vec2 top = vec2( 0.0, 0.14 );
            vec2 middle = vec2( 0.0, 0.0 );
            vec2 bottom = vec2( 0.0, -0.14 );
            vec2 upperLeft = vec2( -0.09, 0.08 );
            vec2 upperRight = vec2( 0.09, 0.08 );
            vec2 lowerLeft = vec2( -0.09, -0.08 );
            vec2 lowerRight = vec2( 0.09, -0.08 );
            float d = dsnMagicRunesSegment( p, top, bottom );

            if ( variant < 1.0 ) {
                d = min( d, dsnMagicRunesSegment( p, top, lowerRight ) );
                d = min( d, dsnMagicRunesSegment( p, upperLeft, middle ) );
            } else if ( variant < 2.0 ) {
                d = min( d, dsnMagicRunesSegment( p, top, upperRight ) );
                d = min( d, dsnMagicRunesSegment( p, middle, lowerLeft ) );
            } else if ( variant < 3.0 ) {
                d = min( d, dsnMagicRunesSegment( p, upperLeft, lowerRight ) );
                d = min( d, dsnMagicRunesSegment( p, upperRight, lowerLeft ) );
            } else if ( variant < 4.0 ) {
                d = min( d, dsnMagicRunesSegment( p, upperLeft, top ) );
                d = min( d, dsnMagicRunesSegment( p, middle, lowerRight ) );
            } else if ( variant < 5.0 ) {
                d = min( d, dsnMagicRunesSegment( p, top, upperRight ) );
                d = min( d, dsnMagicRunesSegment( p, upperRight, bottom ) );
            } else if ( variant < 6.0 ) {
                d = min( d, dsnMagicRunesSegment( p, upperLeft, middle ) );
                d = min( d, dsnMagicRunesSegment( p, middle, lowerRight ) );
            } else {
                d = min( d, dsnMagicRunesSegment( p, top, lowerLeft ) );
                d = min( d, dsnMagicRunesSegment( p, upperRight, bottom ) );
            }
            return d;
        }

        vec3 dsnMagicRunes() {
            vec3 worldUp = normalize( vDsnMagicRunesWorldUp );
            vec3 reference = abs( worldUp.z ) < 0.99
                ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
            vec3 right = normalize( cross( worldUp, reference ) );
            vec3 forward = normalize( cross( right, worldUp ) );
            mat3 runeBasis = mat3( right, worldUp, forward );

            vec3 origin = transpose( runeBasis ) * vDsnMagicRunesPosition
                / diceSize() * 1.068;
            vec3 ray = transpose( runeBasis ) * normalize( vDsnMagicRunesRay );
            origin = dsnMagicRunesRotate( origin );
            ray = dsnMagicRunesRotate( ray );

            float b = dot( origin, ray );
            float h = b * b - dot( origin, origin ) + 0.68 * 0.68;
            if ( h < 0.0 ) return vec3( 0.0 );

            float t = max( -b - sqrt( h ), 0.0 );
            float end = -b + sqrt( h );
            float stepLength = ( end - t ) / 32.0;
            float time = dsnMagicRunesTime;
            vec3 runeLight = vec3( 0.0 );
            float absorbed = 1.0;

            for ( int i = 0; i < 32; i++ ) {
                if ( t > end ) break;

                vec3 p = origin + ray * ( t + stepLength * 0.5 );
                float radius = length( p.xy );
                float depthFade = exp( -abs( p.z ) * 2.8 );
                float spin = time * 0.08;
                mat2 rotation = mat2(
                    cos( spin ), -sin( spin ),
                    sin( spin ), cos( spin )
                );
                vec2 runeP = rotation * p.xy;

                float glyphGlow = 0.0;
                for ( int runeIndex = 0; runeIndex < 12; runeIndex++ ) {
                    float index = float( runeIndex );
                    float seed = dsnMagicRunesHash( vec2( index, 7.0 ) );
                    float angle = index * 0.523598775 + time * 0.025
                        + ( seed - 0.5 ) * dsnMagicRunesRandomPlacement * 0.12;
                    float distanceFromCenter = 0.25
                        + 0.23 * fract( index * 0.618034 ) * dsnMagicRunesParticleScatter
                        + ( dsnMagicRunesHash( vec2( index, 13.0 ) ) - 0.5 )
                            * dsnMagicRunesRandomPlacement * 0.025;
                    vec2 center = vec2(
                        cos( angle ) * distanceFromCenter,
                        sin( angle ) * distanceFromCenter
                    );
                    float glyphScale = 1.0 + ( seed - 0.5 )
                        * dsnMagicRunesScaleVariation * 0.1;
                    vec2 glyphPosition = ( runeP - center )
                        / ( ( 0.62 + 0.08 * sin( time + index ) ) * glyphScale );
                    float glyphDistance = dsnMagicRunesGlyph(
                        glyphPosition,
                        mod( index, 7.0 )
                    );
                    float pulse = 0.72 + 0.28 * sin( time * 1.8 + index * 1.7 );
                    glyphGlow = max(
                        glyphGlow,
                        exp( -glyphDistance * 58.0 ) * pulse
                    );
                }

                float outerRing = exp( -abs( radius - 0.54 ) * 38.0 );
                float innerRing = exp( -abs( radius - 0.18 ) * 54.0 );
                float spokes = pow(
                    abs( cos( atan( p.y, p.x ) * 6.0 ) ),
                    22.0
                ) * exp( -abs( radius - 0.36 ) * 16.0 );
                float effect = max(
                    glyphGlow,
                    max( outerRing * 0.55, max( innerRing * 0.42, spokes * 0.42 ) )
                );
                effect *= depthFade;

                float seed = dsnMagicRunesHash( floor( p.xy * 18.0 ) );
                vec3 rimColor = dsnMagicRunesHueShift( dsnMagicRunesRim, seed );
                vec3 coreColor = dsnMagicRunesHueShift( dsnMagicRunesCore, seed );
                vec3 effectColor = mix( coreColor, rimColor, smoothstep( 0.12, 0.58, radius ) );
                runeLight += absorbed * effectColor * effect
                    * dsnMagicRunesBrightness * stepLength * 8.0;

                if ( dsnMagicRunesStars > 0.0 ) {
                    vec2 scatteredRuneP = runeP
                        * ( 1.0 + ( dsnMagicRunesParticleScatter - 1.0 ) * 0.05 );
                    vec2 starGrid = floor( scatteredRuneP * 18.0 );
                    vec2 starLocal = fract( scatteredRuneP * 18.0 ) - 0.5;
                    float starSeed = dsnMagicRunesHash( starGrid );
                    vec2 starPlacement = vec2(
                        dsnMagicRunesHash( starGrid + vec2( 21.0, 3.0 ) ),
                        dsnMagicRunesHash( starGrid + vec2( 5.0, 17.0 ) )
                    ) - 0.5;
                    starLocal -= starPlacement * dsnMagicRunesRandomPlacement * 0.1;
                    float star = exp( -dot( starLocal, starLocal ) * 260.0 )
                        * step( 1.0 - dsnMagicRunesStars * 0.035, starSeed );
                    runeLight += rimColor * star * depthFade
                        * dsnMagicRunesStars * stepLength * 3.0;
                }

                absorbed *= exp( -effect * stepLength * 0.4 );
                t += stepLength;
            }

            return runeLight;
        }`;

    static create() {
        const material = new DiceMaterial(
            "taxicrabb-dice.magic_runes",
            "Magic Runes",
            "Taxicrabb Dice"
        )
            .setBase("physical", {
                metalness: 0,
                roughness: 0.12,
                clearcoat: 1,
                clearcoatRoughness: 0.03
            })
            .setFallback("glass")
            .setAnimated()
            .setWeight(2);

        material.addSettingColor({
            id: "rim",
            name: "Rune rim color",
            defaultValue: "#d04cff",
            uniform: "dsnMagicRunesRim"
        });
        material.addSettingColor({
            id: "core",
            name: "Rune core color",
            defaultValue: "#3fa8ff",
            uniform: "dsnMagicRunesCore"
        });
        material.addSettingRange({
            id: "brightness",
            name: "Rune brightness",
            defaultValue: 1,
            min: 0,
            max: 2,
            step: 0.1,
            uniform: "dsnMagicRunesBrightness"
        });
        material.addSettingRange({
            id: "stars",
            name: "Rune motes",
            defaultValue: 1,
            min: 0,
            max: 2,
            step: 0.1,
            uniform: "dsnMagicRunesStars"
        });
        for (const axis of ["X", "Y", "Z"]) {
            material.addSettingRange({
                id: `rotation${axis}`,
                name: `Rotation ${axis} (degrees)`,
                defaultValue: axis === "X" ? 90 : 0,
                min: 0,
                max: 360,
                step: 1,
                uniform: `dsnMagicRunesRotation${axis}`
            });
        }
        material.addSettingRange({
            id: "hueVariation",
            name: "Hue variation",
            defaultValue: 0,
            min: 0,
            max: 10,
            step: 0.1,
            uniform: "dsnMagicRunesHueVariation"
        });
        material.addSettingRange({
            id: "randomPlacement",
            name: "Random particle placement",
            defaultValue: 0,
            min: 0,
            max: 10,
            step: 0.1,
            uniform: "dsnMagicRunesRandomPlacement"
        });
        material.addSettingRange({
            id: "particleScatter",
            name: "Particle scatter",
            defaultValue: 1,
            min: 0,
            max: 10,
            step: 0.1,
            uniform: "dsnMagicRunesParticleScatter"
        });
        material.addSettingRange({
            id: "scaleVariation",
            name: "Scale variation",
            defaultValue: 0,
            min: 0,
            max: 10,
            step: 0.1,
            uniform: "dsnMagicRunesScaleVariation"
        });
        material.addSettingRange({
            id: "hueScale",
            name: "Hue variation scale",
            defaultValue: 1,
            min: 0,
            max: 10,
            step: 0.1,
            uniform: "dsnMagicRunesHueScale"
        });

        material.registerBeforeShaderCompileCallback(shader => {
            shader.uniforms.dsnMagicRunesTime = game.dice3d.uniforms.time;
            shader.vertexShader = shader.vertexShader
                .replace("#include <common>", `#include <common>${MagicRunes.VERTEX_DECLARATIONS}`)
                .replace("#include <begin_vertex>", /* glsl */`#include <begin_vertex>
                    vDsnMagicRunesPosition = position;`)
                .replace("#include <project_vertex>", /* glsl */`#include <project_vertex>
                    vDsnMagicRunesRay = transpose( mat3( modelViewMatrix ) ) * mvPosition.xyz;
                    vDsnMagicRunesWorldUp = transpose( mat3( modelMatrix ) ) * vec3( 0.0, 1.0, 0.0 );`);

            shader.fragmentShader = shader.fragmentShader
                .replace("#include <common>", `#include <common>
                    ${MagicRunes.FRAGMENT_DECLARATIONS}`)
                .replace("#include <map_fragment>", /* glsl */`#include <map_fragment>
                    float dsnMagicRunesOnLabel = smoothstep( -0.05, 0.05, diceLabelOutline() );
                    diffuseColor.rgb = mix( diffuseColor.rgb * 0.18, diffuseColor.rgb, dsnMagicRunesOnLabel );`)
                .replace("#include <emissivemap_fragment>", /* glsl */`#include <emissivemap_fragment>
                    if ( ! diceGlowPass() ) {
                        totalEmissiveRadiance += dsnMagicRunes()
                            * ( 1.0 - dsnMagicRunesOnLabel );
                    }`);
        });

        return material;
    }
}
