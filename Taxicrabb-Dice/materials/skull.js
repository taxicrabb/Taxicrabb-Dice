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
            // Rounded cranium joined to a smaller jaw.
            float cranium = dsnSkullEllipsoid(
                p - vec3( 0.0, 0.10, 0.0 ),
                vec3( 0.34, 0.40, 0.28 )
            );
            float jawBody = dsnSkullRoundBox(
                p - vec3( 0.0, -0.22, 0.015 ),
                vec3( 0.245, 0.19, 0.22 ),
                0.055
            );
            float chin = dsnSkullEllipsoid(
                p - vec3( 0.0, -0.31, 0.17 ),
                vec3( 0.16, 0.085, 0.08 )
            );
            float leftRamus = dsnSkullEllipsoid(
                p - vec3( -0.19, -0.16, 0.045 ),
                vec3( 0.055, 0.15, 0.12 )
            );
            float rightRamus = dsnSkullEllipsoid(
                p - vec3( 0.19, -0.16, 0.045 ),
                vec3( 0.055, 0.15, 0.12 )
            );
            float jaw = min( jawBody, min( chin, min( leftRamus, rightRamus ) ) );

            // Shallow gaps split the front of the mandible into individual teeth.
            for ( int i = 0; i < 7; i++ ) {
                float toothX = ( float( i ) - 3.0 ) * 0.04;
                float toothGap = dsnSkullRoundBox(
                    p - vec3( toothX, -0.22, 0.25 ),
                    vec3( 0.006, 0.04, 0.035 ),
                    0.006
                );
                jaw = max( jaw, -toothGap );
            }

            float chinCleft = dsnSkullRoundBox(
                p - vec3( 0.0, -0.31, 0.25 ),
                vec3( 0.008, 0.025, 0.02 ),
                0.006
            );
            jaw = max( jaw, -chinCleft );
            float skull = min( cranium, jaw );

            // The face points toward +Z. Cut a jaw seam, eye sockets, and a nasal cavity.
            float jawSeam = dsnSkullRoundBox(
                p - vec3( 0.0, -0.16, 0.255 ),
                vec3( 0.17, 0.008, 0.03 ),
                0.005
            );
            float leftEye = dsnSkullEllipsoid(
                p - vec3( -0.14, 0.075, 0.225 ),
                vec3( 0.095, 0.115, 0.10 )
            );
            float rightEye = dsnSkullEllipsoid(
                p - vec3( 0.14, 0.075, 0.225 ),
                vec3( 0.095, 0.115, 0.10 )
            );
            float nose = dsnSkullRoundBox(
                p - vec3( 0.0, -0.105, 0.245 ),
                vec3( 0.045, 0.075, 0.055 ),
                0.025
            );

            skull = max( skull, -jawSeam );
            skull = max( skull, -leftEye );
            skull = max( skull, -rightEye );
            skull = max( skull, -nose );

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

            for ( int i = 0; i < 64; i++ ) {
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

            return dsnSkullIntensity * (
                dsnSkullBone * ( 0.25 + 0.75 * diffuse )
                + dsnSkullGlow * rim * 0.65
            );
        }`;

    static create() {
        const material = new DiceMaterial("taxicrabb-dice.pocket_skull", "Pocket Skull", "Taxicrabb Dice")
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
