import { DiceMaterial } from '../../dice-so-nice/api.js';

export class Firework {
    static VERTEX_DECLARATIONS = /* glsl */`
        varying vec3 vDsnFireworkPosition;
        varying vec3 vDsnFireworkRay;
        varying vec3 vDsnFireworkWorldUp;`;

    static FRAGMENT_DECLARATIONS = /* glsl */`
        uniform vec3 dsnFireworkColor;
        uniform vec3 dsnFireworkGlow;
        uniform float dsnFireworkIntensity;
        uniform float dsnFireworkSpeed;
        uniform float dsnFireworkSize;
        uniform float dsnFireworkScatter;
        uniform float dsnFireworkStartRandomness;
        uniform float dsnFireworkRotationX;
        uniform float dsnFireworkRotationY;
        uniform float dsnFireworkRotationZ;
        uniform float dsnFireworkHueVariation;
        uniform float dsnFireworkTime;

        varying vec3 vDsnFireworkPosition;
        varying vec3 vDsnFireworkRay;
        varying vec3 vDsnFireworkWorldUp;

        float dsnFireworkHash( vec2 p ) {
            return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 );
        }

        vec3 dsnFireworkHue( vec3 color, float turns ) {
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

        vec3 dsnFireworkRotate( vec3 p ) {
            vec3 angle = radians( vec3(
                dsnFireworkRotationX,
                dsnFireworkRotationY,
                dsnFireworkRotationZ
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

        float dsnFireworkSegment( vec2 p, vec2 a, vec2 b ) {
            vec2 pa = p - a;
            vec2 ba = b - a;
            float h = clamp( dot( pa, ba ) / max( dot( ba, ba ), 0.000001 ), 0.0, 1.0 );
            return length( pa - ba * h );
        }

        vec2 dsnFireworkBurst( vec2 p, float time, float offset, float rotation, vec2 center ) {
            float cycle = floor( time * 0.55 + offset );
            float phase = fract( time * 0.55 + offset );
            float fade = exp( -phase * 2.7 ) * ( 1.0 - smoothstep( 0.72, 1.0, phase ) );
            vec2 light = vec2( 0.0 );

            for ( int i = 0; i < 16; i++ ) {
                float index = float( i );
                float seed = dsnFireworkHash( vec2( index + cycle * 17.0, offset * 43.0 + 1.0 ) );
                float angle = rotation + cycle * 0.61 + index * 0.392699
                    + ( seed - 0.5 ) * 0.10;
                vec2 direction = vec2( cos( angle ), sin( angle ) );
                float radius = phase * dsnFireworkScatter
                    * ( 0.46 + ( seed - 0.5 ) * 0.06 );
                float trail = 0.035 + seed * 0.025;
                float startAngle = dsnFireworkHash( vec2( seed, cycle + index ) ) * 6.2831853;
                vec2 startOffset = vec2( cos( startAngle ), sin( startAngle ) )
                    * dsnFireworkStartRandomness * 0.12;
                vec2 start = direction * max( radius - trail, 0.0 ) + startOffset;
                vec2 end = direction * radius;
                float distanceToSpark = dsnFireworkSegment( p - center, start, end );
                float twinkle = 0.72 + 0.28 * sin( time * ( 7.0 + seed * 3.0 ) + index * 2.4 );

                light.x += exp( -distanceToSpark * 145.0 ) * fade * twinkle;
                light.y += exp( -distanceToSpark * 38.0 ) * fade * 0.18;
            }

            return light;
        }

        vec3 dsnFirework() {
            vec3 worldUp = normalize( vDsnFireworkWorldUp );
            vec3 reference = abs( worldUp.z ) < 0.99
                ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
            vec3 right = normalize( cross( worldUp, reference ) );
            vec3 forward = normalize( cross( right, worldUp ) );
            mat3 fireworkBasis = mat3( right, worldUp, forward );

            vec3 origin = transpose( fireworkBasis ) * vDsnFireworkPosition
                / diceSize() * 1.068 / dsnFireworkSize;
            vec3 ray = transpose( fireworkBasis ) * normalize( vDsnFireworkRay );
            origin = dsnFireworkRotate( origin );
            ray = dsnFireworkRotate( ray );
            float b = dot( origin, ray );
            float fireworkRadius = 0.8 * dsnFireworkScatter;
            float h = b * b - dot( origin, origin ) + fireworkRadius * fireworkRadius;
            if ( h < 0.0 ) return vec3( 0.0 );

            float t = max( -b - sqrt( h ), 0.0 );
            float end = -b + sqrt( h );
            float stepLength = ( end - t ) / 24.0;
            float time = dsnFireworkTime * dsnFireworkSpeed;
            vec3 fireworkLight = vec3( 0.0 );

            for ( int i = 0; i < 24; i++ ) {
                if ( t > end ) break;

                vec3 p = origin + ray * ( t + stepLength * 0.5 );
                float depthFade = exp( -abs( p.z ) * 2.2 );
                vec2 firstBurst = dsnFireworkBurst( p.xy, time, 0.0, 0.0, vec2( 0.0 ) );
                vec2 secondBurst = dsnFireworkBurst( p.xy, time, 0.38, 0.31, vec2( 0.13, -0.11 ) );
                vec2 thirdBurst = dsnFireworkBurst( p.xy, time, 0.68, -0.42, vec2( -0.12, 0.1 ) );
                float sparks = firstBurst.x + secondBurst.x + thirdBurst.x;
                float glow = firstBurst.y + secondBurst.y + thirdBurst.y;

                float hueShift = dsnFireworkHueVariation * 0.1
                    * ( dsnFireworkHash( floor( p.xy * 12.0 ) ) - 0.5 );
                fireworkLight += ( dsnFireworkHue( dsnFireworkColor, hueShift ) * sparks + dsnFireworkGlow * glow )
                    * depthFade * stepLength * 5.5;
                t += stepLength;
            }

            return dsnFireworkIntensity * fireworkLight;
        }`;

    static create() {
        const material = new DiceMaterial(
            "taxicrabb-dice.firework",
            "Firework",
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
            id: "fireworkColor",
            name: "Firework color",
            defaultValue: "#ff5a36",
            uniform: "dsnFireworkColor"
        });
        material.addSettingColor({
            id: "glowColor",
            name: "Glow color",
            defaultValue: "#ffd46b",
            uniform: "dsnFireworkGlow"
        });
        material.addSettingRange({
            id: "intensity",
            name: "Firework intensity",
            defaultValue: 1,
            min: 0,
            max: 5,
            step: 0.1,
            uniform: "dsnFireworkIntensity"
        });
        material.addSettingRange({
            id: "speed",
            name: "Firework speed",
            defaultValue: 1,
            min: 0.1,
            max: 5,
            step: 0.1,
            uniform: "dsnFireworkSpeed"
        });
        material.addSettingRange({
            id: "size",
            name: "Firework size",
            defaultValue: 1,
            min: 0.1,
            max: 10,
            step: 0.1,
            uniform: "dsnFireworkSize"
        });
        material.addSettingRange({
            id: "scatter",
            name: "Particle scatter",
            defaultValue: 1,
            min: 1,
            max: 10,
            step: 0.1,
            uniform: "dsnFireworkScatter"
        });
        material.addSettingRange({
            id: "startRandomness",
            name: "Particle start randomness",
            defaultValue: axis === "X" ? 90 : 0,
            min: 0,
            max: 1,
            step: 0.01,
            uniform: "dsnFireworkStartRandomness"
        });
        for (const axis of ["X", "Y", "Z"]) {
            material.addSettingRange({
                id: `rotation${axis}`,
                name: `Rotation ${axis} (degrees)`,
                defaultValue: 0,
                min: 0,
                max: 360,
                step: 1,
                uniform: `dsnFireworkRotation${axis}`
            });
        }
        material.addSettingRange({
            id: "hueVariation",
            name: "Hue variation",
            defaultValue: 0,
            min: 0,
            max: 10,
            step: 0.1,
            uniform: "dsnFireworkHueVariation"
        });

        material.registerBeforeShaderCompileCallback(shader => {
            shader.uniforms.dsnFireworkTime = game.dice3d.uniforms.time;

            shader.vertexShader = shader.vertexShader
                .replace("#include <common>", `#include <common>${Firework.VERTEX_DECLARATIONS}`)
                .replace("#include <begin_vertex>", /* glsl */`#include <begin_vertex>
                    vDsnFireworkPosition = position;`)
                .replace("#include <project_vertex>", /* glsl */`#include <project_vertex>
                    vDsnFireworkRay = transpose( mat3( modelViewMatrix ) ) * mvPosition.xyz;
                    vDsnFireworkWorldUp = transpose( mat3( modelMatrix ) ) * vec3( 0.0, 1.0, 0.0 );`);

            shader.fragmentShader = shader.fragmentShader
                .replace("#include <common>", `#include <common>
                    ${Firework.FRAGMENT_DECLARATIONS}`)
                .replace("#include <map_fragment>", /* glsl */`#include <map_fragment>
                    float dsnFireworkOnLabel = smoothstep( -0.05, 0.05, diceLabelOutline() );
                    diffuseColor.rgb = mix( diffuseColor.rgb * 0.18, diffuseColor.rgb, dsnFireworkOnLabel );`)
                .replace("#include <emissivemap_fragment>", /* glsl */`#include <emissivemap_fragment>
                    if ( ! diceGlowPass() ) {
                        totalEmissiveRadiance += dsnFirework() * ( 1.0 - dsnFireworkOnLabel );
                    }`);
        });

        return material;
    }
}
