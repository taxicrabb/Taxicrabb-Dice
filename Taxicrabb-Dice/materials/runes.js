import { DiceMaterial } from '../../dice-so-nice/api.js';

export class PocketRunes {
    static VERTEX_DECLARATIONS = /* glsl */`
        varying vec3 vDsnRunesPosition;
        varying vec3 vDsnRunesRay;`;

    static FRAGMENT_DECLARATIONS = /* glsl */`
        uniform vec3 dsnRunesColor;
        uniform vec3 dsnRunesAura;
        uniform float dsnRunesIntensity;
        uniform float dsnRunesSpeed;
        uniform float dsnRunesTime;

        varying vec3 vDsnRunesPosition;
        varying vec3 vDsnRunesRay;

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
            float distanceToGlyph = dsnRunesSegment( p, top, bottom );

            if ( variant < 0.5 ) {
                distanceToGlyph = min( distanceToGlyph, dsnRunesSegment( p, top, right ) );
                distanceToGlyph = min( distanceToGlyph, dsnRunesSegment( p, right, middle ) );
                distanceToGlyph = min( distanceToGlyph, dsnRunesSegment( p, middle, left ) );
            } else if ( variant < 1.5 ) {
                distanceToGlyph = min( distanceToGlyph, dsnRunesSegment( p, top, left ) );
                distanceToGlyph = min( distanceToGlyph, dsnRunesSegment( p, left, bottom ) );
                distanceToGlyph = min( distanceToGlyph, dsnRunesSegment( p, middle, right ) );
            } else if ( variant < 2.5 ) {
                distanceToGlyph = min( distanceToGlyph, dsnRunesSegment( p, top, right ) );
                distanceToGlyph = min( distanceToGlyph, dsnRunesSegment( p, right, bottom ) );
                distanceToGlyph = min( distanceToGlyph, dsnRunesSegment( p, middle, left ) );
            } else {
                distanceToGlyph = min( distanceToGlyph, dsnRunesSegment( p, top, left ) );
                distanceToGlyph = min( distanceToGlyph, dsnRunesSegment( p, left, middle ) );
                distanceToGlyph = min( distanceToGlyph, dsnRunesSegment( p, middle, right ) );
                distanceToGlyph = min( distanceToGlyph, dsnRunesSegment( p, right, bottom ) );
            }

            return distanceToGlyph;
        }

        float dsnRunesMarkings( vec3 p, float angle ) {
            float runeGlow = 0.0;

            for ( int i = 0; i < 8; i++ ) {
                float index = float( i );
                float runeAngle = angle + index * 0.78539816;
                float c = cos( runeAngle );
                float s = sin( runeAngle );
                vec2 radialPosition = vec2( c, s ) * 0.36;
                vec2 local = mat2( c, -s, s, c ) * p.xy - radialPosition;
                float glyphDistance = dsnRunesGlyph( local, mod( index, 4.0 ) );
                runeGlow = max( runeGlow, exp( -glyphDistance * 115.0 ) );
            }

            float radius = length( p.xy );
            float outerRing = exp( -abs( radius - 0.49 ) * 100.0 );
            float innerRing = exp( -abs( radius - 0.19 ) * 85.0 );
            float centerStar = exp( -abs( radius - 0.075 ) * 60.0 )
                * ( 0.55 + 0.45 * sin( atan( p.y, p.x ) * 6.0 + angle * 2.0 ) );
            return max( runeGlow, max( outerRing * 0.55, max( innerRing * 0.4, centerStar ) ) );
        }

        vec3 dsnRunesRotateY( vec3 p, float angle ) {
            float c = cos( angle );
            float s = sin( angle );
            return vec3( c * p.x - s * p.z, p.y, s * p.x + c * p.z );
        }

        vec3 dsnRunes() {
            vec3 origin = vDsnRunesPosition / diceSize() * 1.068;
            vec3 ray = normalize( vDsnRunesRay );

            float time = dsnRunesTime * dsnRunesSpeed;
            float spin = time * 0.16;
            origin = dsnRunesRotateY( origin, spin );
            ray = dsnRunesRotateY( ray, spin );

            float b = dot( origin, ray );
            float h = b * b - dot( origin, origin ) + 0.72 * 0.72;
            if ( h < 0.0 ) return vec3( 0.0 );

            float t = max( -b - sqrt( h ), 0.0 );
            float end = -b + sqrt( h );
            float stepLength = ( end - t ) / 32.0;
            float runeAngle = time * 0.42;
            float pulse = 0.78 + 0.22 * sin( time * 2.1 );
            vec3 runeLight = vec3( 0.0 );
            float aura = 0.0;

            for ( int i = 0; i < 32; i++ ) {
                if ( t > end ) break;

                vec3 p = origin + ray * ( t + stepLength * 0.5 );
                float depthFade = exp( -abs( p.z ) * 2.0 );
                float markings = dsnRunesMarkings( p, runeAngle );
                runeLight += dsnRunesColor * markings * depthFade * stepLength * 10.0;
                aura += exp( -abs( length( p.xy ) - 0.36 ) * 8.0 )
                    * depthFade * stepLength;
                t += stepLength;
            }

            return dsnRunesIntensity * pulse
                * ( runeLight + dsnRunesAura * aura * 0.22 );
        }`;

    static create() {
        const material = new DiceMaterial(
            "taxicrabb-dice.pocket_runes",
            "Pocket Magical Runes",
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

        material.registerBeforeShaderCompileCallback(shader => {
            shader.uniforms.dsnRunesTime = game.dice3d.uniforms.time;

            shader.vertexShader = shader.vertexShader
                .replace("#include <common>", `#include <common>${PocketRunes.VERTEX_DECLARATIONS}`)
                .replace("#include <begin_vertex>", /* glsl */`#include <begin_vertex>
                    vDsnRunesPosition = position;`)
                .replace("#include <project_vertex>", /* glsl */`#include <project_vertex>
                    vDsnRunesRay = transpose( mat3( modelViewMatrix ) ) * mvPosition.xyz;`);

            shader.fragmentShader = shader.fragmentShader
                .replace("#include <common>", `#include <common>
                    ${PocketRunes.FRAGMENT_DECLARATIONS}`)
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
