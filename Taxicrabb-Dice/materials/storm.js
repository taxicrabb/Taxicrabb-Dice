import { DiceMaterial } from '../../dice-so-nice/api.js';

export class LightningStorm {
    static VERTEX_DECLARATIONS = /* glsl */`
        varying vec3 vDsnStormPosition;
        varying vec3 vDsnStormRay;`;

    static FRAGMENT_DECLARATIONS = /* glsl */`
        uniform vec3 dsnStormCloudColor;
        uniform vec3 dsnStormLightningColor;
        uniform float dsnStormIntensity;
        uniform float dsnStormSpeed;
        uniform float dsnStormLightningCount;
        uniform float dsnStormLightningScale;
        uniform float dsnStormLightningScatter;
        uniform float dsnStormLightningRandomness;
        uniform float dsnStormTime;

        varying vec3 vDsnStormPosition;
        varying vec3 vDsnStormRay;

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

        float dsnStormSegmentDistance( vec3 p, vec3 a, vec3 b ) {
            vec3 pa = p - a;
            vec3 ba = b - a;
            float h = clamp( dot( pa, ba ) / dot( ba, ba ), 0.0, 1.0 );
            return length( pa - ba * h );
        }

        float dsnStormBoltDistance( vec3 p, float seed, float scale, float randomness ) {
            float distanceToBolt = 10.0;

            for ( int i = 0; i < 7; i++ ) {
                float index = float( i );
                float y0 = ( 0.38 - index * 0.11 ) * scale;
                float y1 = ( 0.27 - index * 0.11 ) * scale;
                float x0 = 0.09 * scale * randomness * sin( seed * 1.7 + index * 2.8 );
                float x1 = 0.09 * scale * randomness * sin( seed * 1.7 + ( index + 1.0 ) * 2.8 );
                float z0 = 0.055 * scale * randomness * cos( seed * 1.3 + index * 2.1 );
                float z1 = 0.055 * scale * randomness * cos( seed * 1.3 + ( index + 1.0 ) * 2.1 );

                distanceToBolt = min(
                    distanceToBolt,
                    dsnStormSegmentDistance( p, vec3( x0, y0, z0 ), vec3( x1, y1, z1 ) )
                );

                if ( i == 1 || i == 3 || i == 5 ) {
                    float branchSide = sin( seed * 2.3 + index * 1.9 ) < 0.0
                        ? -1.0 : 1.0;
                    vec3 branchStart = vec3( x1, y1, z1 );
                    vec3 branchEnd = branchStart + vec3(
                        branchSide * ( 0.13 + abs( sin( seed * 1.9 + index * 3.1 ) ) * 0.10 )
                            * scale * randomness,
                        -0.10 * scale,
                        0.09 * scale * randomness * cos( seed * 2.7 + index * 2.4 )
                    );
                    distanceToBolt = min(
                        distanceToBolt,
                        dsnStormSegmentDistance( p, branchStart, branchEnd )
                    );
                }
            }

            return distanceToBolt;
        }

        vec3 dsnStormRotateY( vec3 p, float angle ) {
            float c = cos( angle );
            float s = sin( angle );
            return vec3( c * p.x - s * p.z, p.y, s * p.x + c * p.z );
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
                exp( -max( phase - 0.16, 0.0 ) * 18.0 ) * step( 0.16, phase )
                + 0.45 * exp( -abs( phase - 0.31 ) * 42.0 )
            );

            vec3 cloudLight = vec3( 0.0 );
            float cloudOpacity = 0.0;
            float boltLight = 0.0;
            float boltSeed = cycle;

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
                    * dsnStormCloudColor * ( 0.48 + 0.52 * broadCloud );
                cloudOpacity += ( 1.0 - cloudOpacity ) * sampleOpacity;

                for ( int boltIndex = 0; boltIndex < 10; boltIndex++ ) {
                    if ( float( boltIndex ) >= dsnStormLightningCount ) break;

                    float index = float( boltIndex );
                    float seed = boltSeed + index * 17.0;
                    vec3 scatterOffset = (
                        vec3(
                            dsnStormHash( vec3( seed, 1.0, 2.0 ) ),
                            dsnStormHash( vec3( seed, 3.0, 4.0 ) ),
                            dsnStormHash( vec3( seed, 5.0, 6.0 ) )
                        ) - 0.5
                    ) * 2.0 * ( dsnStormLightningScatter - 1.0 ) * 0.035;
                    float boltDistance = dsnStormBoltDistance(
                        p - scatterOffset,
                        seed,
                        dsnStormLightningScale,
                        dsnStormLightningRandomness
                    );
                    float core = exp( -boltDistance * 82.0 );
                    float halo = exp( -boltDistance * 24.0 );
                    boltLight += ( core + halo * 0.12 ) * flash * stepLength * 8.0;
                }

                t += stepLength;
            }

            return dsnStormIntensity * (
                cloudLight + dsnStormLightningColor * boltLight
            );
        }`;

    static create() {
        const material = new DiceMaterial(
            "taxicrabb-dice.lightning_storm",
            "Lightning Storm",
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
            name: "Lightning color",
            defaultValue: "#a9eaff",
            uniform: "dsnStormLightningColor"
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
            name: "Lightning speed",
            defaultValue: 1,
            min: 0.1,
            max: 3,
            step: 0.1,
            uniform: "dsnStormSpeed"
        });
        material.addSettingRange({
            id: "lightningCount",
            name: "Lightning count",
            defaultValue: 1,
            min: 1,
            max: 10,
            step: 1,
            uniform: "dsnStormLightningCount"
        });
        material.addSettingRange({
            id: "lightningScale",
            name: "Lightning scale",
            defaultValue: 1,
            min: 1,
            max: 10,
            step: 0.1,
            uniform: "dsnStormLightningScale"
        });
        material.addSettingRange({
            id: "lightningScatter",
            name: "Lightning scatter",
            defaultValue: 1,
            min: 1,
            max: 10,
            step: 0.1,
            uniform: "dsnStormLightningScatter"
        });
        material.addSettingRange({
            id: "lightningRandomness",
            name: "Lightning randomness",
            defaultValue: 1,
            min: 0,
            max: 10,
            step: 0.1,
            uniform: "dsnStormLightningRandomness"
        });

        material.registerBeforeShaderCompileCallback(shader => {
            shader.uniforms.dsnStormTime = game.dice3d.uniforms.time;

            shader.vertexShader = shader.vertexShader
                .replace("#include <common>", `#include <common>${LightningStorm.VERTEX_DECLARATIONS}`)
                .replace("#include <begin_vertex>", /* glsl */`#include <begin_vertex>
                    vDsnStormPosition = position;`)
                .replace("#include <project_vertex>", /* glsl */`#include <project_vertex>
                    vDsnStormRay = transpose( mat3( modelViewMatrix ) ) * mvPosition.xyz;`);

            shader.fragmentShader = shader.fragmentShader
                .replace("#include <common>", `#include <common>
                    ${LightningStorm.FRAGMENT_DECLARATIONS}`)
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
