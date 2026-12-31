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

        float dsnMothWing( vec3 p, float angle, float span, float width, float thickness ) {
            float c = cos( angle );
            float s = sin( angle );
            vec2 q = vec2( c * p.x + s * p.y, -s * p.x + c * p.y );
            float along = q.y;
            float t = clamp( along / span, 0.0, 1.0 );
            float profile = pow( max( sin( 3.14159265 * t ), 0.0 ), 0.68 );
            float curve = width * 0.16 * t * t;
            float across = abs( q.x - curve ) - width * profile;
            float ends = max( -along, along - span );
            float planar = max( across, ends );
            float depth = abs( p.z ) - thickness;
            return length( max( vec2( planar, depth ), 0.0 ) )
                + min( max( planar, depth ), 0.0 );
        }

        float dsnMothLine2( vec2 p, vec2 a, vec2 b ) {
            vec2 pa = p - a;
            vec2 ba = b - a;
            float h = clamp( dot( pa, ba ) / dot( ba, ba ), 0.0, 1.0 );
            return length( pa - ba * h );
        }

        float dsnMothMap( vec3 p ) {
            float flap = 0.045 * sin( dsnMothTime * 2.4 );

            float moth = dsnMothWing( p, 0.62 + flap, 0.48, 0.19, 0.022 );
            moth = min( moth, dsnMothWing( p, -0.62 - flap, 0.48, 0.19, 0.022 ) );
            moth = min( moth, dsnMothWing( p - vec3( 0.0, -0.10, 0.0 ), 2.15 + flap, 0.39, 0.16, 0.02 ) );
            moth = min( moth, dsnMothWing( p - vec3( 0.0, -0.10, 0.0 ), -2.15 - flap, 0.39, 0.16, 0.02 ) );

            // Long, fine hindwing tails are the luna moth's signature shape.
            moth = min( moth, dsnMothSegment(
                p, vec3( -0.20, -0.39, 0.0 ), vec3( -0.31, -0.72, 0.0 ), 0.014
            ) );
            moth = min( moth, dsnMothSegment(
                p, vec3( 0.20, -0.39, 0.0 ), vec3( 0.31, -0.72, 0.0 ), 0.014
            ) );

            // Tapered abdomen, thorax, and round head.
            moth = min( moth, dsnMothEllipsoid(
                p, vec3( 0.0, -0.20, 0.0 ), vec3( 0.052, 0.27, 0.055 ), 0.0
            ) );
            moth = min( moth, dsnMothEllipsoid(
                p, vec3( 0.0, 0.08, 0.0 ), vec3( 0.065, 0.15, 0.065 ), 0.0
            ) );
            moth = min( moth, dsnMothEllipsoid(
                p, vec3( 0.0, 0.27, 0.015 ), vec3( 0.075, 0.07, 0.065 ), 0.0
            ) );

            // Comb-like antennae and delicate legs.
            moth = min( moth, dsnMothSegment(
                p, vec3( -0.025, 0.32, 0.0 ), vec3( -0.15, 0.47, 0.0 ), 0.008
            ) );
            moth = min( moth, dsnMothSegment(
                p, vec3( 0.025, 0.32, 0.0 ), vec3( 0.15, 0.47, 0.0 ), 0.008
            ) );
            for ( int i = 0; i < 5; i++ ) {
                float t = float( i ) / 4.0;
                float y = 0.34 + t * 0.10;
                float x = 0.04 + t * 0.09;
                moth = min( moth, dsnMothSegment(
                    p, vec3( -x, y, 0.0 ), vec3( -x - 0.045, y + 0.025, 0.0 ), 0.006
                ) );
                moth = min( moth, dsnMothSegment(
                    p, vec3( x, y, 0.0 ), vec3( x + 0.045, y + 0.025, 0.0 ), 0.006
                ) );
            }

            for ( int i = 0; i < 3; i++ ) {
                float y = 0.02 - float( i ) * 0.11;
                float x = 0.045 + float( i ) * 0.02;
                moth = min( moth, dsnMothSegment(
                    p, vec3( -x, y, 0.0 ), vec3( -0.14, y - 0.12, 0.0 ), 0.008
                ) );
                moth = min( moth, dsnMothSegment(
                    p, vec3( x, y, 0.0 ), vec3( 0.14, y - 0.12, 0.0 ), 0.008
                ) );
            }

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

            // Luna moths have pale, translucent-looking eyespots and fine veins.
            float leftFore = length( ( hit.xy - vec2( -0.12, 0.22 ) ) * vec2( 1.0, 1.25 ) );
            float rightFore = length( ( hit.xy - vec2( 0.12, 0.22 ) ) * vec2( 1.0, 1.25 ) );
            float leftHind = length( ( hit.xy - vec2( -0.18, -0.25 ) ) * vec2( 1.0, 1.15 ) );
            float rightHind = length( ( hit.xy - vec2( 0.18, -0.25 ) ) * vec2( 1.0, 1.15 ) );
            float spots = max(
                max( 1.0 - smoothstep( 0.009, 0.018, abs( leftFore - 0.052 ) ),
                    1.0 - smoothstep( 0.009, 0.018, abs( rightFore - 0.052 ) ) ),
                max( 1.0 - smoothstep( 0.008, 0.017, abs( leftHind - 0.042 ) ),
                    1.0 - smoothstep( 0.008, 0.017, abs( rightHind - 0.042 ) ) )
            );
            float veinDistance = min(
                min( dsnMothLine2( hit.xy, vec2( 0.0, 0.10 ), vec2( -0.29, 0.46 ) ),
                    dsnMothLine2( hit.xy, vec2( 0.0, 0.10 ), vec2( 0.29, 0.46 ) ) ),
                min( dsnMothLine2( hit.xy, vec2( 0.0, -0.10 ), vec2( -0.28, -0.45 ) ),
                    dsnMothLine2( hit.xy, vec2( 0.0, -0.10 ), vec2( 0.28, -0.45 ) ) )
            );
            float veins = 1.0 - smoothstep( 0.004, 0.012, veinDistance );
            float abdomenBands = ( 1.0 - smoothstep( 0.012, 0.028,
                abs( mod( hit.y + 0.20, 0.075 ) - 0.0375 ) ) )
                * ( 1.0 - smoothstep( 0.07, 0.12, abs( hit.x ) ) );

            vec3 surfaceColor = dsnMothWing * ( 0.92 + veins * 0.10 );
            surfaceColor = mix( surfaceColor, dsnMothGlow * 0.72, spots * 0.9 );
            surfaceColor = mix( surfaceColor, dsnMothGlow * 0.78, abdomenBands * 0.55 );
            return dsnMothIntensity * (
                surfaceColor * ( 0.25 + 0.75 * diffuse )
                + dsnMothGlow * rim * 0.55
            );
        }`;

    static create() {
        const material = new DiceMaterial("taxicrabb-dice.pocket_luna_moth", "Pocket Luna Moth", "Taxicrabb Dice")
            .setBase("physical", {
                metalness: 0,
                roughness: 0.32,
                clearcoat: 0.45,
                clearcoatRoughness: 0.16
            })
            .setFallback("glass")
            .setAnimated()
            .setWeight(2);

        material.addSettingColor({
            id: "wing",
            name: "Wing color",
            defaultValue: "#9dcc55",
            uniform: "dsnMothWing"
        });
        material.addSettingColor({
            id: "glow",
            name: "Glow color",
            defaultValue: "#f4e7b0",
            uniform: "dsnMothGlow"
        });
        material.addSettingRange({
            id: "intensity",
            name: "Glow intensity",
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
