import { DiceMaterial } from '../../dice-so-nice/api.js';

export class BaroviaStorm {
    static VERTEX_DECLARATIONS = /* glsl */`
        varying vec3 vDsnStormPosition;
        varying vec3 vDsnStormRay;
        varying vec3 vDsnStormWorldUp;`;

    static FRAGMENT_DECLARATIONS = /* glsl */`
        uniform vec3 dsnStormCloudColor;
        uniform vec3 dsnStormLightningColor;
        uniform float dsnStormIntensity;
        uniform float dsnStormSpeed;
        uniform float dsnStormMoonScale;
        uniform float dsnStormMoonRotationX;
        uniform float dsnStormMoonRotationY;
        uniform float dsnStormMoonRotationZ;
        uniform vec3 dsnStormMoonColor;
        uniform float dsnStormTime;

        varying vec3 vDsnStormPosition;
        varying vec3 vDsnStormRay;
        varying vec3 vDsnStormWorldUp;

        float dsnStormHash( vec3 p ) {
            return fract( sin( dot( p, vec3( 127.1, 311.7, 74.7 ) ) ) * 43758.5453 );
        }

        float dsnStormNoise( vec3 p ) {
            vec3 cell = floor( p );
            vec3 local = fract( p );
            local = local * local * ( 3.0 - 2.0 * local );

            float n000 = dsnStormHash( cell );
            float n100 = dsnStormHash( cell + vec3( 1.0, 0.0, 0.0 ) );
            float n010 = dsnStormHash( cell + vec3( 0.0, 1.0, 0.0 ) );
            float n110 = dsnStormHash( cell + vec3( 1.0, 1.0, 0.0 ) );
            float n001 = dsnStormHash( cell + vec3( 0.0, 0.0, 1.0 ) );
            float n101 = dsnStormHash( cell + vec3( 1.0, 0.0, 1.0 ) );
            float n011 = dsnStormHash( cell + vec3( 0.0, 1.0, 1.0 ) );
            float n111 = dsnStormHash( cell + vec3( 1.0, 1.0, 1.0 ) );

            return mix(
                mix( mix( n000, n100, local.x ), mix( n010, n110, local.x ), local.y ),
                mix( mix( n001, n101, local.x ), mix( n011, n111, local.x ), local.y ),
                local.z
            );
        }

        vec3 dsnStormRotateY( vec3 p, float angle ) {
            float c = cos( angle );
            float s = sin( angle );
            return vec3( c * p.x - s * p.z, p.y, s * p.x + c * p.z );
        }

        vec3 dsnStormRotateMoon( vec3 p ) {
            vec3 angle = radians( vec3(
                dsnStormMoonRotationX,
                dsnStormMoonRotationY,
                dsnStormMoonRotationZ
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

        vec3 dsnStorm() {
            vec3 origin = vDsnStormPosition / diceSize() * 1.068;
            vec3 ray = normalize( vDsnStormRay );

            float spin = dsnStormTime * 0.12;
            origin = dsnStormRotateY( origin, spin );
            ray = dsnStormRotateY( ray, spin );

            float b = dot( origin, ray );
            float h = b * b - dot( origin, origin ) + 0.72 * 0.72;
            if ( h < 0.0 ) return vec3( 0.0 );

            float t = max( -b - sqrt( h ), 0.0 );
            float end = -b + sqrt( h );
            float stepLength = ( end - t ) / 36.0;
            float lightningTime = dsnStormTime * dsnStormSpeed;
            float cycle = floor( lightningTime * 1.3 );
            float phase = fract( lightningTime * 1.3 );
            float flashChance = step( 0.30, dsnStormHash( vec3( cycle, 4.0, 8.0 ) ) );
            float flash = flashChance * (
                exp( -max( phase - 0.12, 0.0 ) * 16.0 ) * step( 0.12, phase )
                + 0.5 * exp( -abs( phase - 0.29 ) * 38.0 )
            );

            vec3 cloudLight = vec3( 0.0 );
            float cloudOpacity = 0.0;

            for ( int i = 0; i < 36; i++ ) {
                if ( t > end || cloudOpacity > 0.96 ) break;

                vec3 p = origin + ray * ( t + stepLength * 0.5 );
                vec3 drift = vec3(
                    dsnStormTime * 0.035,
                    -dsnStormTime * 0.02,
                    dsnStormTime * 0.027
                );
                float broadCloud = dsnStormNoise( p * 4.2 + drift );
                float cloudDetail = dsnStormNoise( p * 8.5 - drift * 1.6 );
                float density = smoothstep( 0.40, 0.78, broadCloud * 0.72 + cloudDetail * 0.28 );
                density *= 1.0 - smoothstep( 0.48, 0.70, length( p ) );
                float sampleOpacity = density * 0.085;

                cloudLight += ( 1.0 - cloudOpacity ) * sampleOpacity
                    * dsnStormCloudColor * ( 0.48 + 0.52 * broadCloud )
                    * ( 1.0 + flash * density * 5.0 );
                cloudOpacity += ( 1.0 - cloudOpacity ) * sampleOpacity;

                t += stepLength;
            }

            vec3 worldUp = normalize( vDsnStormWorldUp );
            vec3 reference = abs( worldUp.z ) < 0.99
                ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
            vec3 right = normalize( cross( worldUp, reference ) );
            vec3 forward = normalize( cross( right, worldUp ) );
            mat3 moonBasis = mat3( right, worldUp, forward );
            vec3 moonOrigin = transpose( moonBasis ) * vDsnStormPosition / diceSize() * 1.068;
            vec3 moonRay = transpose( moonBasis ) * normalize( vDsnStormRay );
            moonOrigin = dsnStormRotateMoon( moonOrigin );
            moonRay = dsnStormRotateMoon( moonRay );

            vec3 moonLight = vec3( 0.0 );
            if ( abs( moonRay.z ) > 0.0001 ) {
                float moonT = ( 0.22 - moonOrigin.z ) / moonRay.z;
                if ( moonT > 0.0 ) {
                    vec2 moonPosition = moonOrigin.xy + moonRay.xy * moonT;
                    vec2 moonCenter = vec2( 0.28, 0.25 );
                    float moonRadius = 0.12 * dsnStormMoonScale;
                    float outerDistance = length( moonPosition - moonCenter ) - moonRadius;
                    float innerDistance = length(
                        moonPosition - moonCenter - vec2( moonRadius * 0.48, 0.0 )
                    ) - moonRadius * 0.88;
                    float crescentDistance = max( outerDistance, -innerDistance );
                    float crescent = 1.0 - smoothstep(
                        -0.002, 0.002, crescentDistance
                    );
                    moonLight = dsnStormMoonColor * crescent * 3.0;
                }
            }

            return dsnStormIntensity * (
                cloudLight + dsnStormLightningColor * flash * cloudOpacity * 0.45
                + moonLight
            );
        }`;

    static create() {
        const material = new DiceMaterial(
            "taxicrabb-dice.barovia_storm",
            "Barovia Storm",
            "Taxicrabb Dice"
        )
            .setBase("physical", {
                metalness: 0,
                roughness: 0.25,
                clearcoat: 0.6,
                clearcoatRoughness: 0.1
            })
            .setFallback("glass")
            .setAnimated()
            .setWeight(2);

        material.addSettingColor({
            id: "cloudColor",
            name: "Cloud color",
            defaultValue: "#172b55",
            uniform: "dsnStormCloudColor"
        });
        material.addSettingColor({
            id: "lightningColor",
            name: "Cloud flash color",
            defaultValue: "#a9eaff",
            uniform: "dsnStormLightningColor"
        });
        material.addSettingColor({
            id: "moonColor",
            name: "Moon color",
            defaultValue: "#ff0604",
            uniform: "dsnStormMoonColor"
        });
        material.addSettingRange({
            id: "intensity",
            name: "Storm intensity",
            defaultValue: 1,
            min: 0,
            max: 5,
            step: 0.1,
            uniform: "dsnStormIntensity"
        });
        material.addSettingRange({
            id: "speed",
            name: "Flash speed",
            defaultValue: 1,
            min: 0.1,
            max: 3,
            step: 0.1,
            uniform: "dsnStormSpeed"
        });
        material.addSettingRange({
            id: "moonScale",
            name: "Crescent moon scale",
            defaultValue: 1,
            min: 0.0001,
            max: 100,
            step: 0.0001,
            uniform: "dsnStormMoonScale"
        });
        for (const axis of ["X", "Y", "Z"]) {
            material.addSettingRange({
                id: `moonRotation${axis}`,
                name: `Moon rotation ${axis} (degrees)`,
                defaultValue: 0,
                min: 0,
                max: 360,
                step: 1,
                uniform: `dsnStormMoonRotation${axis}`
            });
        }

        material.registerBeforeShaderCompileCallback(shader => {
            shader.uniforms.dsnStormTime = game.dice3d.uniforms.time;

            shader.vertexShader = shader.vertexShader
                .replace("#include <common>", `#include <common>${BaroviaStorm.VERTEX_DECLARATIONS}`)
                .replace("#include <begin_vertex>", /* glsl */`#include <begin_vertex>
                    vDsnStormPosition = position;`)
                .replace("#include <project_vertex>", /* glsl */`#include <project_vertex>
                    vDsnStormRay = transpose( mat3( modelViewMatrix ) ) * mvPosition.xyz;
                    vDsnStormWorldUp = transpose( mat3( modelMatrix ) ) * vec3( 0.0, 1.0, 0.0 );`);

            shader.fragmentShader = shader.fragmentShader
                .replace("#include <common>", `#include <common>
                    ${BaroviaStorm.FRAGMENT_DECLARATIONS}`)
                .replace("#include <map_fragment>", /* glsl */`#include <map_fragment>
                    float dsnStormOnLabel = smoothstep( -0.05, 0.05, diceLabelOutline() );
                    diffuseColor.rgb = mix( diffuseColor.rgb * 0.18, diffuseColor.rgb, dsnStormOnLabel );`)
                .replace("#include <emissivemap_fragment>", /* glsl */`#include <emissivemap_fragment>
                    if ( ! diceGlowPass() ) {
                        totalEmissiveRadiance += dsnStorm() * ( 1.0 - dsnStormOnLabel );
                    }`);
        });

        return material;
    }
}
