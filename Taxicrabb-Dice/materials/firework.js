import { DiceMaterial } from '../../dice-so-nice/api.js';

export class PocketFirework {
    static VERTEX_DECLARATIONS = /* glsl */`
        varying vec3 vDsnFireworkPosition;
        varying vec3 vDsnFireworkRay;`;

    static FRAGMENT_DECLARATIONS = /* glsl */`
        uniform vec3 dsnFireworkColor;
        uniform vec3 dsnFireworkGlow;
        uniform float dsnFireworkIntensity;
        uniform float dsnFireworkSpeed;
        uniform float dsnFireworkTime;

        varying vec3 vDsnFireworkPosition;
        varying vec3 vDsnFireworkRay;

        float dsnFireworkHash( vec2 p ) {
            return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 );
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

            for ( int i = 0; i < 8; i++ ) {
                float index = float( i );
                float seed = dsnFireworkHash( vec2( index + cycle * 17.0, offset * 43.0 + 1.0 ) );
                float angle = rotation + cycle * 0.61 + index * 0.78539816
                    + ( seed - 0.5 ) * 0.11;
                vec2 direction = vec2( cos( angle ), sin( angle ) );
                float radius = phase * ( 0.18 + seed * 0.25 );
                float trail = 0.035 + seed * 0.035;
                vec2 start = direction * max( radius - trail, 0.0 );
                vec2 end = direction * radius;
                float distanceToSpark = dsnFireworkSegment( p - center, start, end );
                float twinkle = 0.72 + 0.28 * sin( time * ( 7.0 + seed * 3.0 ) + index * 2.4 );

                light.x += exp( -distanceToSpark * 145.0 ) * fade * twinkle;
                light.y += exp( -distanceToSpark * 38.0 ) * fade * 0.18;
            }

            return light;
        }

        vec3 dsnFireworkRotateY( vec3 p, float angle ) {
            float c = cos( angle );
            float s = sin( angle );
            return vec3( c * p.x - s * p.z, p.y, s * p.x + c * p.z );
        }

        vec3 dsnFirework() {
            vec3 origin = vDsnFireworkPosition / diceSize() * 1.068;
            vec3 ray = normalize( vDsnFireworkRay );

            float spin = dsnFireworkTime * 0.12;
            origin = dsnFireworkRotateY( origin, spin );
            ray = dsnFireworkRotateY( ray, spin );

            float b = dot( origin, ray );
            float h = b * b - dot( origin, origin ) + 0.72 * 0.72;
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
                vec2 secondBurst = dsnFireworkBurst( p.xy, time, 0.46, 0.31, vec2( 0.18, -0.14 ) );
                float sparks = firstBurst.x + secondBurst.x;
                float glow = firstBurst.y + secondBurst.y;

                fireworkLight += ( dsnFireworkColor * sparks + dsnFireworkGlow * glow )
                    * depthFade * stepLength * 12.0;
                t += stepLength;
            }

            return dsnFireworkIntensity * fireworkLight;
        }`;

    static create() {
        const material = new DiceMaterial(
            "taxicrabb-dice.pocket_firework",
            "Pocket Firework",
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

        material.registerBeforeShaderCompileCallback(shader => {
            shader.uniforms.dsnFireworkTime = game.dice3d.uniforms.time;

            shader.vertexShader = shader.vertexShader
                .replace("#include <common>", `#include <common>${PocketFirework.VERTEX_DECLARATIONS}`)
                .replace("#include <begin_vertex>", /* glsl */`#include <begin_vertex>
                    vDsnFireworkPosition = position;`)
                .replace("#include <project_vertex>", /* glsl */`#include <project_vertex>
                    vDsnFireworkRay = transpose( mat3( modelViewMatrix ) ) * mvPosition.xyz;`);

            shader.fragmentShader = shader.fragmentShader
                .replace("#include <common>", `#include <common>
                    ${PocketFirework.FRAGMENT_DECLARATIONS}`)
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
