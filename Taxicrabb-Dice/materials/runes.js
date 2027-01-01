import { DiceMaterial } from '../../dice-so-nice/api.js';

export class Runes {
    static VERTEX_DECLARATIONS = /* glsl */`
        varying vec3 vDsnRunesPosition;
        varying vec3 vDsnRunesRay;
        varying vec3 vDsnRunesWorldUp;`;

    static FRAGMENT_DECLARATIONS = /* glsl */`
        uniform vec3 dsnRunesColor;
        uniform vec3 dsnRunesAura;
        uniform float dsnRunesIntensity;
        uniform float dsnRunesSpeed;
        uniform float dsnRunesSize;
        uniform float dsnRunesScaleX;
        uniform float dsnRunesScaleY;
        uniform float dsnRunesScaleZ;
        uniform float dsnRunesRotationX;
        uniform float dsnRunesRotationY;
        uniform float dsnRunesRotationZ;
        uniform float dsnRunesRandomPlacement;
        uniform float dsnRunesParticleScatter;
        uniform float dsnRunesScaleVariation;
        uniform float dsnRunesHueVariation;
        uniform float dsnRunesHueScale;
        uniform float dsnRunesTime;

        varying vec3 vDsnRunesPosition;
        varying vec3 vDsnRunesRay;
        varying vec3 vDsnRunesWorldUp;

        float dsnRunesHash( vec2 p ) {
            return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 );
        }

        vec3 dsnRunesHue( vec3 color, float turns ) {
            float y = dot( color, vec3( 0.299, 0.587, 0.114 ) );
            float i = dot( color, vec3( 0.596, -0.274, -0.322 ) );
            float q = dot( color, vec3( 0.211, -0.523, 0.312 ) );
            float angle = turns * 6.2831853;
            float rotatedI = i * cos( angle ) - q * sin( angle );
            float rotatedQ = i * sin( angle ) + q * cos( angle );
            return clamp( vec3(
                y + 0.956 * rotatedI + 0.621 * rotatedQ,
                y - 0.272 * rotatedI - 0.647 * rotatedQ,
                y - 1.106 * rotatedI + 1.703 * rotatedQ
            ), 0.0, 1.0 );
        }

        vec3 dsnRunesRotate( vec3 p ) {
            vec3 angle = radians( vec3(
                dsnRunesRotationX,
                dsnRunesRotationY,
                dsnRunesRotationZ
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

        float dsnRunesSegment( vec2 p, vec2 a, vec2 b ) {
            vec2 pa = p - a;
            vec2 ba = b - a;
            float h = clamp( dot( pa, ba ) / dot( ba, ba ), 0.0, 1.0 );
            return length( pa - ba * h );
        }

        float dsnRunesGlyph( vec2 p, float variant ) {
            vec2 top = vec2( 0.0, 0.052 );
            vec2 middle = vec2( 0.0, 0.0 );
            vec2 bottom = vec2( 0.0, -0.052 );
            vec2 left = vec2( -0.034, 0.0 );
            vec2 right = vec2( 0.034, 0.0 );
            vec2 upperLeft = vec2( -0.03, 0.026 );
            vec2 upperRight = vec2( 0.03, 0.026 );
            vec2 lowerLeft = vec2( -0.03, -0.026 );
            vec2 lowerRight = vec2( 0.03, -0.026 );
            float distanceToGlyph = dsnRunesSegment( p, top, bottom );

            if ( variant < 0.5 ) {
                distanceToGlyph = min( distanceToGlyph, dsnRunesSegment( p, top, right ) );
                distanceToGlyph = min( distanceToGlyph, dsnRunesSegment( p, middle, right ) );
            } else if ( variant < 1.5 ) {
                distanceToGlyph = min( distanceToGlyph, dsnRunesSegment( p, top, left ) );
                distanceToGlyph = min( distanceToGlyph, dsnRunesSegment( p, middle, left ) );
            } else if ( variant < 2.5 ) {
                distanceToGlyph = min( distanceToGlyph, dsnRunesSegment( p, top, upperLeft ) );
                distanceToGlyph = min( distanceToGlyph, dsnRunesSegment( p, top, upperRight ) );
            } else if ( variant < 3.5 ) {
                distanceToGlyph = min( distanceToGlyph, dsnRunesSegment( p, upperLeft, middle ) );
                distanceToGlyph = min( distanceToGlyph, dsnRunesSegment( p, upperRight, middle ) );
                distanceToGlyph = min( distanceToGlyph, dsnRunesSegment( p, middle, bottom ) );
            } else if ( variant < 4.5 ) {
                distanceToGlyph = min( distanceToGlyph, dsnRunesSegment( p, middle, upperRight ) );
                distanceToGlyph = min( distanceToGlyph, dsnRunesSegment( p, middle, lowerRight ) );
            } else if ( variant < 5.5 ) {
                distanceToGlyph = min( distanceToGlyph, dsnRunesSegment( p, middle, upperLeft ) );
                distanceToGlyph = min( distanceToGlyph, dsnRunesSegment( p, middle, lowerLeft ) );
            } else if ( variant < 6.5 ) {
                distanceToGlyph = min( distanceToGlyph, dsnRunesSegment( p, upperLeft, upperRight ) );
                distanceToGlyph = min( distanceToGlyph, dsnRunesSegment( p, upperLeft, middle ) );
                distanceToGlyph = min( distanceToGlyph, dsnRunesSegment( p, middle, lowerRight ) );
            } else {
                distanceToGlyph = min( distanceToGlyph, dsnRunesSegment( p, top, upperRight ) );
                distanceToGlyph = min( distanceToGlyph, dsnRunesSegment( p, upperRight, middle ) );
                distanceToGlyph = min( distanceToGlyph, dsnRunesSegment( p, middle, lowerLeft ) );
                distanceToGlyph = min( distanceToGlyph, dsnRunesSegment( p, lowerLeft, bottom ) );
            }

            return distanceToGlyph;
        }

        float dsnRunesMarkings( vec3 p ) {
            float runeGlow = 0.0;

            for ( int i = 0; i < 12; i++ ) {
                float index = float( i );
                float seed = dsnRunesHash( vec2( index, 7.0 ) );
                float angle = index * 2.39996323 + 0.16 * sin( index * 1.7 )
                    + ( seed - 0.5 ) * dsnRunesRandomPlacement * 0.12;
                float radius = 0.1 + 0.39 * fract( index * 0.618034 )
                    * dsnRunesParticleScatter
                    + ( dsnRunesHash( vec2( index, 13.0 ) ) - 0.5 )
                        * dsnRunesRandomPlacement * 0.025;
                vec3 center = vec3(
                    cos( angle ) * radius,
                    sin( angle ) * radius,
                    ( mod( index, 3.0 ) - 1.0 ) * 0.24
                );
                float glyphScale = 1.0 + ( seed - 0.5 ) * dsnRunesScaleVariation * 0.1;
                float glyphDistance = dsnRunesGlyph(
                    ( p.xy - center.xy ) / ( dsnRunesSize * glyphScale ),
                    mod( index, 8.0 )
                );
                float depthFade = exp( -abs( p.z - center.z ) * 36.0 );
                runeGlow = max( runeGlow, exp( -glyphDistance * 115.0 ) * depthFade );
            }

            float radius = length( p.xy );
            float outerRing = exp( -abs( radius - 0.49 ) * 100.0 );
            float innerRing = exp( -abs( radius - 0.19 ) * 85.0 );
            float centerStar = exp( -abs( radius - 0.075 ) * 60.0 )
                * ( 0.55 + 0.45 * cos( atan( p.y, p.x ) * 6.0 ) );
            return max( runeGlow, max( outerRing * 0.55, max( innerRing * 0.4, centerStar ) ) );
        }

        vec3 dsnRunes() {
            vec3 worldUp = normalize( vDsnRunesWorldUp );
            vec3 reference = abs( worldUp.z ) < 0.99
                ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
            vec3 right = normalize( cross( worldUp, reference ) );
            vec3 forward = normalize( cross( right, worldUp ) );
            mat3 runeBasis = mat3( right, worldUp, forward );

            float time = dsnRunesTime * dsnRunesSpeed;
            vec3 origin = transpose( runeBasis ) * vDsnRunesPosition / diceSize() * 1.068;
            vec3 ray = transpose( runeBasis ) * normalize( vDsnRunesRay );
            origin = dsnRunesRotate( origin );
            ray = dsnRunesRotate( ray );

            float b = dot( origin, ray );
            float h = b * b - dot( origin, origin ) + 0.72 * 0.72;
            if ( h < 0.0 ) return vec3( 0.0 );

            float t = max( -b - sqrt( h ), 0.0 );
            float end = -b + sqrt( h );
            float stepLength = ( end - t ) / 32.0;
            float pulse = 0.78 + 0.22 * sin( time * 2.1 );
            vec3 runeLight = vec3( 0.0 );
            float aura = 0.0;

            for ( int i = 0; i < 32; i++ ) {
                if ( t > end ) break;

                vec3 p = origin + ray * ( t + stepLength * 0.5 );
                p *= vec3( dsnRunesScaleX, dsnRunesScaleY, dsnRunesScaleZ );
                float depthFade = exp( -abs( p.z ) * 2.0 );
                float markings = dsnRunesMarkings( p );
                float radialDistance = length( p.xy );
                float waveRadius = fract( time * 0.22 ) * 0.62;
                float edgeFade = 1.0 - smoothstep( 0.43, 0.62, radialDistance );
                float emission = exp( -abs( radialDistance - waveRadius ) * 18.0 ) * edgeFade;
                float hueShift = dsnRunesHueVariation * dsnRunesHueScale * 0.01
                    * ( dsnRunesHash( floor( p.xy * 12.0 ) ) - 0.5 );
                runeLight += dsnRunesHue( dsnRunesColor, hueShift )
                    * markings * emission * depthFade * stepLength * 10.0;
                aura += exp( -abs( radialDistance - 0.36 ) * 8.0 )
                    * emission * depthFade * stepLength;
                t += stepLength;
            }

            return dsnRunesIntensity * pulse
                * ( runeLight + dsnRunesAura * aura * 0.22 );
        }`;

    static create() {
        const material = new DiceMaterial(
            "taxicrabb-dice.runes",
            "Magical Runes",
            "Taxicrabb Dice"
        )
            .setBase("physical", {
                metalness: 0,
                roughness: 0.24,
                clearcoat: 0.6,
                clearcoatRoughness: 0.1
            })
            .setFallback("glass")
            .setAnimated()
            .setWeight(2);

        material.addSettingColor({
            id: "runeColor",
            name: "Rune color",
            defaultValue: "#ffd77a",
            uniform: "dsnRunesColor"
        });
        material.addSettingColor({
            id: "auraColor",
            name: "Aura color",
            defaultValue: "#a77aff",
            uniform: "dsnRunesAura"
        });
        material.addSettingRange({
            id: "intensity",
            name: "Rune intensity",
            defaultValue: 1,
            min: 0,
            max: 5,
            step: 0.1,
            uniform: "dsnRunesIntensity"
        });
        material.addSettingRange({
            id: "speed",
            name: "Rune speed",
            defaultValue: 1,
            min: 0.1,
            max: 5,
            step: 0.1,
            uniform: "dsnRunesSpeed"
        });
        material.addSettingRange({
            id: "size",
            name: "Rune size",
            defaultValue: 1,
            min: 0.1,
            max: 10,
            step: 0.1,
            uniform: "dsnRunesSize"
        });
        for (const axis of ["X", "Y", "Z"]) {
            material.addSettingRange({
                id: `scale${axis}`,
                name: `${axis.toLowerCase()} scale`,
                defaultValue: 1,
                min: 0.1,
                max: 10,
                step: 0.1,
                uniform: `dsnRunesScale${axis}`
            });
            material.addSettingRange({
                id: `rotation${axis}`,
                name: `Rotation ${axis} (degrees)`,
                defaultValue: axis === "X" ? 90 : 0,
                min: 0,
                max: 360,
                step: 1,
                uniform: `dsnRunesRotation${axis}`
            });
        }
        material.addSettingRange({
            id: "hueVariation",
            name: "Hue variation",
            defaultValue: 0,
            min: 0,
            max: 10,
            step: 0.1,
            uniform: "dsnRunesHueVariation"
        });
        material.addSettingRange({
            id: "randomPlacement",
            name: "Random particle placement",
            defaultValue: 0,
            min: 0,
            max: 10,
            step: 0.1,
            uniform: "dsnRunesRandomPlacement"
        });
        material.addSettingRange({
            id: "particleScatter",
            name: "Particle scatter",
            defaultValue: 1,
            min: 0,
            max: 10,
            step: 0.1,
            uniform: "dsnRunesParticleScatter"
        });
        material.addSettingRange({
            id: "scaleVariation",
            name: "Scale variation",
            defaultValue: 0,
            min: 0,
            max: 10,
            step: 0.1,
            uniform: "dsnRunesScaleVariation"
        });
        material.addSettingRange({
            id: "hueScale",
            name: "Hue variation scale",
            defaultValue: 1,
            min: 0,
            max: 10,
            step: 0.1,
            uniform: "dsnRunesHueScale"
        });

        material.registerBeforeShaderCompileCallback(shader => {
            shader.uniforms.dsnRunesTime = game.dice3d.uniforms.time;

            shader.vertexShader = shader.vertexShader
                .replace("#include <common>", `#include <common>${Runes.VERTEX_DECLARATIONS}`)
                .replace("#include <begin_vertex>", /* glsl */`#include <begin_vertex>
                    vDsnRunesPosition = position;`)
                .replace("#include <project_vertex>", /* glsl */`#include <project_vertex>
                    vDsnRunesRay = transpose( mat3( modelViewMatrix ) ) * mvPosition.xyz;
                    vDsnRunesWorldUp = transpose( mat3( modelMatrix ) ) * vec3( 0.0, 1.0, 0.0 );`);

            shader.fragmentShader = shader.fragmentShader
                .replace("#include <common>", `#include <common>
                    ${Runes.FRAGMENT_DECLARATIONS}`)
                .replace("#include <map_fragment>", /* glsl */`#include <map_fragment>
                    float dsnRunesOnLabel = smoothstep( -0.05, 0.05, diceLabelOutline() );
                    diffuseColor.rgb = mix( diffuseColor.rgb * 0.18, diffuseColor.rgb, dsnRunesOnLabel );`)
                .replace("#include <emissivemap_fragment>", /* glsl */`#include <emissivemap_fragment>
                    if ( ! diceGlowPass() ) {
                        totalEmissiveRadiance += dsnRunes() * ( 1.0 - dsnRunesOnLabel );
                    }`);
        });

        return material;
    }
}
