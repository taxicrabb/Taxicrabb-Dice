import { DiceMaterial } from '../../dice-so-nice/api.js';

export class PocketSkull {
    static VERTEX_DECLARATIONS = /* glsl */`
        varying vec3 vDsnSkullPosition;
        varying vec3 vDsnSkullRay;`;

    static FRAGMENT_DECLARATIONS = /* glsl */`
        uniform vec3 dsnSkullBone;
        uniform vec3 dsnSkullGlow;
        uniform float dsnSkullIntensity;
        uniform float dsnSkullTime;

        varying vec3 vDsnSkullPosition;
        varying vec3 vDsnSkullRay;

        float dsnSkullEllipsoid( vec3 p, vec3 r ) {
            float k0 = length( p / r );
            float k1 = length( p / ( r * r ) );
            return k0 * ( k0 - 1.0 ) / k1;
        }

        float dsnSkullRoundBox( vec3 p, vec3 b, float r ) {
            vec3 q = abs( p ) - b;
            return length( max( q, 0.0 ) )
                + min( max( q.x, max( q.y, q.z ) ), 0.0 ) - r;
        }

        float dsnSkullMap( vec3 p ) {
            // A broad cranial vault tapering toward the face.
            float cranium = dsnSkullEllipsoid(
                p - vec3( 0.0, 0.10, 0.0 ),
                vec3( 0.34, 0.40, 0.28 )
            );
            float occipital = dsnSkullEllipsoid(
                p - vec3( 0.0, 0.08, -0.075 ),
                vec3( 0.31, 0.36, 0.25 )
            );
            cranium = min( cranium, occipital );

            // Flattened cheek and maxillary structures give the face a less
            // egg-shaped, more human profile.
            float leftCheek = dsnSkullEllipsoid(
                p - vec3( -0.205, -0.065, 0.205 ),
                vec3( 0.085, 0.13, 0.075 )
            );
            float rightCheek = dsnSkullEllipsoid(
                p - vec3( 0.205, -0.065, 0.205 ),
                vec3( 0.085, 0.13, 0.075 )
            );
            float maxilla = dsnSkullRoundBox(
                p - vec3( 0.0, -0.17, 0.225 ),
                vec3( 0.19, 0.105, 0.095 ),
                0.035
            );

            // A deep, stepped mandible with separate ramus and chin.
            float jawBody = dsnSkullRoundBox(
                p - vec3( 0.0, -0.22, 0.015 ),
                vec3( 0.245, 0.15, 0.215 ),
                0.045
            );
            float chin = dsnSkullEllipsoid(
                p - vec3( 0.0, -0.31, 0.17 ),
                vec3( 0.18, 0.095, 0.105 )
            );
            float leftRamus = dsnSkullEllipsoid(
                p - vec3( -0.205, -0.12, 0.04 ),
                vec3( 0.065, 0.19, 0.12 )
            );
            float rightRamus = dsnSkullEllipsoid(
                p - vec3( 0.205, -0.12, 0.04 ),
                vec3( 0.065, 0.19, 0.12 )
            );
            float jaw = min( jawBody, min( chin, min( leftRamus, rightRamus ) ) );

            // Separate, shallow tooth sockets and a small chin cleft.
            for ( int i = 0; i < 8; i++ ) {
                float toothX = ( float( i ) - 3.5 ) * 0.048;
                float toothGap = dsnSkullRoundBox(
                    p - vec3( toothX, -0.235, 0.255 ),
                    vec3( 0.006, 0.045, 0.035 ),
                    0.006
                );
                jaw = max( jaw, -toothGap );
            }

            float chinCleft = dsnSkullRoundBox(
                p - vec3( 0.0, -0.335, 0.25 ),
                vec3( 0.009, 0.032, 0.022 ),
                0.006
            );
            jaw = max( jaw, -chinCleft );
            float skull = min( cranium, min( jaw, min( leftCheek, min( rightCheek, maxilla ) ) ) );

            // The face points toward +Z. Cut asymmetric socket openings,
            // a heart-shaped nasal cavity, and the external auditory regions.
            float jawSeam = dsnSkullRoundBox(
                p - vec3( 0.0, -0.16, 0.255 ),
                vec3( 0.21, 0.008, 0.04 ),
                0.005
            );
            float leftEye = dsnSkullEllipsoid(
                p - vec3( -0.145, 0.055, 0.235 ),
                vec3( 0.105, 0.125, 0.105 )
            );
            float rightEye = dsnSkullEllipsoid(
                p - vec3( 0.145, 0.055, 0.235 ),
                vec3( 0.105, 0.125, 0.105 )
            );
            float nose = dsnSkullRoundBox(
                p - vec3( 0.0, -0.105, 0.255 ),
                vec3( 0.055, 0.095, 0.065 ),
                0.025
            );
            float nasalBridge = dsnSkullEllipsoid(
                p - vec3( 0.0, -0.005, 0.28 ),
                vec3( 0.025, 0.12, 0.025 )
            );
            skull = min( skull, nasalBridge );

            float leftBrow = dsnSkullEllipsoid(
                p - vec3( -0.145, 0.17, 0.245 ),
                vec3( 0.13, 0.055, 0.065 )
            );
            float rightBrow = dsnSkullEllipsoid(
                p - vec3( 0.145, 0.17, 0.245 ),
                vec3( 0.13, 0.055, 0.065 )
            );
            skull = min( skull, min( leftBrow, rightBrow ) );

            float leftEar = dsnSkullEllipsoid(
                p - vec3( -0.315, -0.06, -0.005 ),
                vec3( 0.05, 0.095, 0.045 )
            );
            float rightEar = dsnSkullEllipsoid(
                p - vec3( 0.315, -0.06, -0.005 ),
                vec3( 0.05, 0.095, 0.045 )
            );

            skull = max( skull, -jawSeam );
            skull = max( skull, -leftEye );
            skull = max( skull, -rightEye );
            skull = max( skull, -nose );
            skull = max( skull, -leftEar );
            skull = max( skull, -rightEar );

            return skull;
        }

        vec3 dsnSkullRotateY( vec3 p, float angle ) {
            float c = cos( angle );
            float s = sin( angle );
            return vec3( c * p.x - s * p.z, p.y, s * p.x + c * p.z );
        }

        vec3 dsnSkullNormal( vec3 p ) {
            const float e = 0.002;
            return normalize( vec3(
                dsnSkullMap( p + vec3( e, 0.0, 0.0 ) ) - dsnSkullMap( p - vec3( e, 0.0, 0.0 ) ),
                dsnSkullMap( p + vec3( 0.0, e, 0.0 ) ) - dsnSkullMap( p - vec3( 0.0, e, 0.0 ) ),
                dsnSkullMap( p + vec3( 0.0, 0.0, e ) ) - dsnSkullMap( p - vec3( 0.0, 0.0, e ) )
            ) );
        }

        vec3 dsnSkull() {
            // Keep the skull at the same relative scale as the original d20 effect.
            vec3 origin = vDsnSkullPosition / diceSize() * 1.068;
            vec3 ray = normalize( vDsnSkullRay );

            // Rotate the skull slowly inside the die.
            float spin = dsnSkullTime * 0.22;
            origin = dsnSkullRotateY( origin, spin );
            ray = dsnSkullRotateY( ray, spin );

            // Bound the ray march to a sphere around the skull.
            float b = dot( origin, ray );
            float h = b * b - dot( origin, origin ) + 0.65 * 0.65;
            if ( h < 0.0 ) return vec3( 0.0 );

            float t = max( -b - sqrt( h ), 0.0 );
            float end = -b + sqrt( h );
            vec3 hit = vec3( 0.0 );
            bool found = false;

            for ( int i = 0; i < 96; i++ ) {
                if ( t > end ) break;

                vec3 p = origin + ray * t;
                float d = dsnSkullMap( p );

                if ( d < 0.002 ) {
                    hit = p;
                    found = true;
                    break;
                }

                t += max( d * 0.8, 0.001 );
            }

            if ( ! found ) return vec3( 0.0 );

            vec3 normal = dsnSkullNormal( hit );
            float diffuse = max( dot( normal, normalize( vec3( 0.4, 0.7, 1.0 ) ) ), 0.0 );
            float rim = pow( 1.0 - max( dot( normal, -ray ), 0.0 ), 2.0 );

            // Fine surface variation and cranial sutures keep the material
            // from looking like a smooth synthetic shell.
            float grain = sin( hit.x * 82.0 ) * sin( hit.y * 74.0 )
                * sin( hit.z * 68.0 );
            float pores = smoothstep( 0.72, 0.96, grain );

            float sagittal = 1.0 - smoothstep( 0.008, 0.018, abs( hit.x ) );
            float coronal = 1.0 - smoothstep( 0.012, 0.026,
                abs( hit.y - ( 0.42 - 0.10 * abs( hit.x ) ) ) );
            float lambdoid = 1.0 - smoothstep( 0.012, 0.028,
                abs( hit.z + 0.16 + 0.25 * abs( hit.x ) ) );
            float sutures = max( sagittal * step( 0.12, hit.y ),
                max( coronal * step( 0.0, hit.z ),
                lambdoid * step( hit.z, -0.05 ) ) );

            vec3 bone = dsnSkullBone * ( 0.92 - pores * 0.10 );
            bone *= mix( 1.0, 0.58, sutures * 0.75 );

            // Warm tooth surfaces sit in the dark lower jaw sockets.
            float toothBand = 1.0 - smoothstep( 0.018, 0.055,
                abs( hit.y + 0.235 ) );
            float toothColumns = 1.0 - smoothstep( 0.012, 0.026,
                abs( mod( hit.x + 0.024, 0.096 ) - 0.048 ) );
            float teeth = toothBand * toothColumns
                * smoothstep( 0.205, 0.270, hit.z );
            bone = mix( bone, dsnSkullBone * 1.12, teeth * 0.88 );

            // Recesses become cooler and darker, like aged bone shadow.
            float socketShade = smoothstep( 0.205, 0.285, hit.z )
                * ( 1.0 - smoothstep( 0.12, 0.22, abs( hit.x ) - 0.02 ) );
            bone *= 1.0 - socketShade * 0.12;

            vec3 specular = dsnSkullGlow * pow( max( dot( reflect( -normalize( vec3( 0.4, 0.7, 1.0 ) ), normal ), -ray ), 0.0 ), 18.0 ) * 0.35;

            return dsnSkullIntensity * (
                bone * ( 0.25 + 0.75 * diffuse )
                + specular
                + dsnSkullGlow * rim * 0.65
            );
        }`;

    static create() {
        const material = new DiceMaterial("taxicrabb-dice.pocket_skull", "Pocket Skull", "Taxicrabb Dice")
            .setBase("physical", {
                metalness: 0,
                roughness: 0.28,
                clearcoat: 0.55,
                clearcoatRoughness: 0.12
            })
            .setFallback("glass")
            .setAnimated()
            .setWeight(2);

        material.addSettingColor({
            id: "bone",
            name: "Bone color",
            defaultValue: "#f0d7aa",
            uniform: "dsnSkullBone"
        });
        material.addSettingColor({
            id: "glow",
            name: "Glow color",
            defaultValue: "#67d9ff",
            uniform: "dsnSkullGlow"
        });
        material.addSettingRange({
            id: "intensity",
            name: "Glow intensity",
            defaultValue: 1,
            min: 0,
            max: 2,
            step: 0.1,
            uniform: "dsnSkullIntensity"
        });

        material.registerBeforeShaderCompileCallback(shader => {
            shader.uniforms.dsnSkullTime = game.dice3d.uniforms.time;

            shader.vertexShader = shader.vertexShader
                .replace("#include <common>", `#include <common>${PocketSkull.VERTEX_DECLARATIONS}`)
                .replace("#include <begin_vertex>", /* glsl */`#include <begin_vertex>
                    vDsnSkullPosition = position;`)
                .replace("#include <project_vertex>", /* glsl */`#include <project_vertex>
                    vDsnSkullRay = transpose( mat3( modelViewMatrix ) ) * mvPosition.xyz;`);

            shader.fragmentShader = shader.fragmentShader
                .replace("#include <common>", `#include <common>
                    ${PocketSkull.FRAGMENT_DECLARATIONS}`)
                .replace("#include <map_fragment>", /* glsl */`#include <map_fragment>
                    float dsnSkullOnLabel = smoothstep( -0.05, 0.05, diceLabelOutline() );
                    diffuseColor.rgb = mix( diffuseColor.rgb * 0.18, diffuseColor.rgb, dsnSkullOnLabel );`)
                .replace("#include <emissivemap_fragment>", /* glsl */`#include <emissivemap_fragment>
                    if ( ! diceGlowPass() ) {
                        totalEmissiveRadiance += dsnSkull() * ( 1.0 - dsnSkullOnLabel );
                    }`);
        });

        return material;
    }
}
