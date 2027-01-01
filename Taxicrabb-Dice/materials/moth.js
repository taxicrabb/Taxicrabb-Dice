import { DiceMaterial } from '../../dice-so-nice/api.js';

export class PocketLunaMoth {
    static VERTEX_DECLARATIONS = /* glsl */`
        varying vec3 vDsnMothPosition;
        varying vec3 vDsnMothRay;`;

    static FRAGMENT_DECLARATIONS = /* glsl */`
        uniform vec3 dsnMothWing;
        uniform vec3 dsnMothGlow;
        uniform float dsnMothIntensity;
        uniform float dsnMothTime;

        varying vec3 vDsnMothPosition;
        varying vec3 vDsnMothRay;

        float dsnMothEllipsoid( vec3 p, vec3 center, vec3 radii, float angle ) {
            vec3 q = p - center;
            float c = cos( angle );
            float s = sin( angle );
            q = vec3( c * q.x + s * q.y, -s * q.x + c * q.y, q.z );

            float k0 = length( q / radii );
            float k1 = length( q / ( radii * radii ) );
            return k0 * ( k0 - 1.0 ) / k1;
        }

        float dsnMothSegment( vec3 p, vec3 a, vec3 b, float radius ) {
            vec3 pa = p - a;
            vec3 ba = b - a;
            float h = clamp( dot( pa, ba ) / dot( ba, ba ), 0.0, 1.0 );
            return length( pa - ba * h ) - radius;
        }

        float dsnMothMap( vec3 p ) {
            float flap = 0.045 * sin( dsnMothTime * 2.4 );

            float moth = dsnMothEllipsoid(
                p, vec3( 0.0, 0.10, 0.0 ), vec3( 0.22, 0.34, 0.045 ), 0.48 + flap
            );
            moth = min( moth, dsnMothEllipsoid(
                p, vec3( 0.0, 0.10, 0.0 ), vec3( 0.22, 0.34, 0.045 ), -0.48 - flap
            ) );

            moth = min( moth, dsnMothEllipsoid(
                p, vec3( 0.0, -0.18, 0.0 ), vec3( 0.21, 0.23, 0.04 ), -0.32 - flap
            ) );
            moth = min( moth, dsnMothEllipsoid(
                p, vec3( 0.0, -0.18, 0.0 ), vec3( 0.21, 0.23, 0.04 ), 0.32 + flap
            ) );

            moth = min( moth, dsnMothEllipsoid(
                p, vec3( 0.0, -0.02, 0.0 ), vec3( 0.055, 0.29, 0.06 ), 0.0
            ) );
            moth = min( moth, dsnMothEllipsoid(
                p, vec3( 0.0, 0.29, 0.015 ), vec3( 0.075, 0.07, 0.065 ), 0.0
            ) );

            moth = min( moth, dsnMothSegment(
                p, vec3( -0.18, -0.29, 0.0 ), vec3( -0.32, -0.61, 0.0 ), 0.018
            ) );
            moth = min( moth, dsnMothSegment(
                p, vec3( 0.18, -0.29, 0.0 ), vec3( 0.32, -0.61, 0.0 ), 0.018
            ) );

            moth = min( moth, dsnMothSegment(
                p, vec3( -0.035, 0.32, 0.0 ), vec3( -0.13, 0.49, 0.0 ), 0.012
            ) );
            moth = min( moth, dsnMothSegment(
                p, vec3( 0.035, 0.32, 0.0 ), vec3( 0.13, 0.49, 0.0 ), 0.012
            ) );

            return moth;
        }

        vec3 dsnMothRotateY( vec3 p, float angle ) {
            float c = cos( angle );
            float s = sin( angle );
            return vec3( c * p.x - s * p.z, p.y, s * p.x + c * p.z );
        }

        vec3 dsnMothNormal( vec3 p ) {
            const float e = 0.002;
            return normalize( vec3(
                dsnMothMap( p + vec3( e, 0.0, 0.0 ) ) - dsnMothMap( p - vec3( e, 0.0, 0.0 ) ),
                dsnMothMap( p + vec3( 0.0, e, 0.0 ) ) - dsnMothMap( p - vec3( 0.0, e, 0.0 ) ),
                dsnMothMap( p + vec3( 0.0, 0.0, e ) ) - dsnMothMap( p - vec3( 0.0, 0.0, e ) )
            ) );
        }

        vec3 dsnMoth() {
            vec3 origin = vDsnMothPosition / diceSize() * 1.068;
            vec3 ray = normalize( vDsnMothRay );

            float spin = dsnMothTime * 0.18;
            origin = dsnMothRotateY( origin, spin );
            ray = dsnMothRotateY( ray, spin );

            float b = dot( origin, ray );
            float h = b * b - dot( origin, origin ) + 0.78 * 0.78;
            if ( h < 0.0 ) return vec3( 0.0 );

            float t = max( -b - sqrt( h ), 0.0 );
            float end = -b + sqrt( h );
            vec3 hit = vec3( 0.0 );
            bool found = false;

            for ( int i = 0; i < 64; i++ ) {
                if ( t > end ) break;

                vec3 p = origin + ray * t;
                float d = dsnMothMap( p );

                if ( d < 0.002 ) {
                    hit = p;
                    found = true;
                    break;
                }

                t += max( d * 0.8, 0.001 );
            }

            if ( ! found ) return vec3( 0.0 );

            vec3 normal = dsnMothNormal( hit );
            float diffuse = max( dot( normal, normalize( vec3( 0.4, 0.7, 1.0 ) ) ), 0.0 );
            float rim = pow( 1.0 - max( dot( normal, -ray ), 0.0 ), 2.0 );

            // Paired eyespots on the forewings.
            float leftSpot = length( ( hit.xy - vec2( -0.19, 0.19 ) ) * vec2( 1.0, 1.3 ) );
            float rightSpot = length( ( hit.xy - vec2( 0.19, 0.19 ) ) * vec2( 1.0, 1.3 ) );
            float spots = max(
                1.0 - smoothstep( 0.012, 0.025, abs( leftSpot - 0.065 ) ),
                1.0 - smoothstep( 0.012, 0.025, abs( rightSpot - 0.065 ) )
            );

            vec3 surfaceColor = mix( dsnMothWing, dsnMothGlow, spots * 0.8 );
            return dsnMothIntensity * (
                surfaceColor * ( 0.25 + 0.75 * diffuse )
                + dsnMothGlow * rim * 0.55
            );
        }`;

    static create() {
        const material = new DiceMaterial("pocket_luna_moth", "DICESONICE.MaterialPocketLunaMoth")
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
            id: "wing",
            name: "DICESONICE.MaterialPocketLunaMothWing",
            defaultValue: "#b5e88b",
            uniform: "dsnMothWing"
        });
        material.addSettingColor({
            id: "glow",
            name: "DICESONICE.MaterialPocketLunaMothGlow",
            defaultValue: "#fff0a6",
            uniform: "dsnMothGlow"
        });
        material.addSettingRange({
            id: "intensity",
            name: "DICESONICE.MaterialPocketLunaMothIntensity",
            defaultValue: 1,
            min: 0,
            max: 2,
            step: 0.1,
            uniform: "dsnMothIntensity"
        });

        material.registerBeforeShaderCompileCallback(shader => {
            shader.uniforms.dsnMothTime = game.dice3d.uniforms.time;

            shader.vertexShader = shader.vertexShader
                .replace("#include <common>", `#include <common>${PocketLunaMoth.VERTEX_DECLARATIONS}`)
                .replace("#include <begin_vertex>", /* glsl */`#include <begin_vertex>
                    vDsnMothPosition = position;`)
                .replace("#include <project_vertex>", /* glsl */`#include <project_vertex>
                    vDsnMothRay = transpose( mat3( modelViewMatrix ) ) * mvPosition.xyz;`);

            shader.fragmentShader = shader.fragmentShader
                .replace("#include <common>", `#include <common>
                    ${PocketLunaMoth.FRAGMENT_DECLARATIONS}`)
                .replace("#include <map_fragment>", /* glsl */`#include <map_fragment>
                    float dsnMothOnLabel = smoothstep( -0.05, 0.05, diceLabelOutline() );
                    diffuseColor.rgb = mix( diffuseColor.rgb * 0.18, diffuseColor.rgb, dsnMothOnLabel );`)
                .replace("#include <emissivemap_fragment>", /* glsl */`#include <emissivemap_fragment>
                    if ( ! diceGlowPass() ) {
                        totalEmissiveRadiance += dsnMoth() * ( 1.0 - dsnMothOnLabel );
                    }`);
        });

        return material;
    }
}
