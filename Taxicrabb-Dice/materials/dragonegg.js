import { DiceMaterial } from '../../dice-so-nice/api.js';

export class PocketDragonEgg {
    static VERTEX_DECLARATIONS = /* glsl */`
        varying vec3 vDsnDragonEggPosition;
        varying vec3 vDsnDragonEggRay;`;

    static FRAGMENT_DECLARATIONS = /* glsl */`
        uniform vec3 dsnDragonEggColor;
        uniform vec3 dsnDragonEggGlow;
        uniform float dsnDragonEggGlowIntensity;
        uniform float dsnDragonEggSpecularity;
        uniform float dsnDragonEggScaleSize;
        uniform float dsnDragonEggBumpIntensity;
        uniform float dsnDragonEggTime;

        varying vec3 vDsnDragonEggPosition;
        varying vec3 vDsnDragonEggRay;

        float dsnDragonEggMap( vec3 p ) {
            float height = 0.66;
            float y = clamp( p.y / height, -0.999, 0.999 );
            float taper = 0.94 - 0.12 * y;
            float radius = 0.48 * sqrt( max( 1.0 - y * y, 0.0 ) ) * taper;
            return ( length( vec2( length( p.xz ) / radius, y ) ) - 1.0 ) * 0.42;
        }

        float dsnDragonEggScaleRelief( vec3 p ) {
            vec2 shellUv = vec2( atan( p.z, p.x ), p.y * 5.0 );
            vec2 scales = shellUv * vec2( 6.0, 5.4 ) * ( dsnDragonEggScaleSize / 10.0 );
            scales.x += mod( floor( scales.y ), 2.0 ) * 0.5;
            vec2 cell = fract( scales ) - 0.5;
            float hexEdge = max(
                abs( cell.y ),
                abs( cell.x ) * 0.8660254 + abs( cell.y ) * 0.5
            );
            float scaleLine = smoothstep( 0.37, 0.45, hexEdge );
            float scaleHighlight = 1.0 - smoothstep( 0.12, 0.45, length( cell + vec2( 0.0, 0.08 ) ) );
            return ( scaleHighlight - scaleLine * 0.7 ) * dsnDragonEggBumpIntensity * 0.0004;
        }

        float dsnDragonEggSurfaceMap( vec3 p ) {
            return dsnDragonEggMap( p ) - dsnDragonEggScaleRelief( p );
        }

        vec3 dsnDragonEggNormal( vec3 p ) {
            const float e = 0.001;
            return normalize( vec3(
                dsnDragonEggSurfaceMap( p + vec3( e, 0.0, 0.0 ) ) - dsnDragonEggSurfaceMap( p - vec3( e, 0.0, 0.0 ) ),
                dsnDragonEggSurfaceMap( p + vec3( 0.0, e, 0.0 ) ) - dsnDragonEggSurfaceMap( p - vec3( 0.0, e, 0.0 ) ),
                dsnDragonEggSurfaceMap( p + vec3( 0.0, 0.0, e ) ) - dsnDragonEggSurfaceMap( p - vec3( 0.0, 0.0, e ) )
            ) );
        }

        vec3 dsnDragonEggRotateY( vec3 p, float angle ) {
            float c = cos( angle );
            float s = sin( angle );
            return vec3( c * p.x - s * p.z, p.y, s * p.x + c * p.z );
        }

        vec3 dsnDragonEgg() {
            vec3 origin = vDsnDragonEggPosition / diceSize() * 1.068;
            vec3 ray = normalize( vDsnDragonEggRay );

            float spin = dsnDragonEggTime * 0.12;
            origin = dsnDragonEggRotateY( origin, spin );
            ray = dsnDragonEggRotateY( ray, spin );

            float b = dot( origin, ray );
            float h = b * b - dot( origin, origin ) + 0.68 * 0.68;
            if ( h < 0.0 ) return vec3( 0.0 );

            float t = max( -b - sqrt( h ), 0.0 );
            float end = -b + sqrt( h );
            vec3 hit = vec3( 0.0 );
            bool found = false;

            for ( int i = 0; i < 72; i++ ) {
                if ( t > end ) break;

                vec3 p = origin + ray * t;
                float d = dsnDragonEggMap( p );

                if ( d < 0.0015 ) {
                    hit = p;
                    found = true;
                    break;
                }

                t += max( d * 0.8, 0.0008 );
            }

            if ( ! found ) return vec3( 0.0 );

            vec3 normal = dsnDragonEggNormal( hit );
            float diffuse = max( dot( normal, normalize( vec3( 0.4, 0.7, 1.0 ) ) ), 0.0 );
            float rim = pow( 1.0 - max( dot( normal, -ray ), 0.0 ), 2.0 );

            vec2 shellUv = vec2( atan( hit.z, hit.x ), hit.y * 5.0 );
            vec2 scales = shellUv * vec2( 6.0, 5.4 ) * ( dsnDragonEggScaleSize / 10.0 );
            scales.x += mod( floor( scales.y ), 2.0 ) * 0.5;
            vec2 cell = fract( scales ) - 0.5;
            float hexEdge = max(
                abs( cell.y ),
                abs( cell.x ) * 0.8660254 + abs( cell.y ) * 0.5
            );
            float scaleLine = smoothstep( 0.37, 0.45, hexEdge );
            float scaleHighlight = 1.0 - smoothstep( 0.12, 0.45, length( cell + vec2( 0.0, 0.08 ) ) );
            float cracks = scaleLine * ( 0.45 + 0.55 * sin( hit.y * 7.44 + hit.x * 4.08 ) );

            vec3 shell = dsnDragonEggColor * ( 0.78 + 0.14 * scaleHighlight );
            shell = mix( shell, dsnDragonEggGlow, cracks * 0.32 );

            float specular = pow(
                max( dot( reflect( -normalize( vec3( 0.4, 0.7, 1.0 ) ), normal ), -ray ), 0.0 ),
                mix( 4.0, 64.0, dsnDragonEggSpecularity )
            );
            vec3 highlights = dsnDragonEggGlow * specular * dsnDragonEggSpecularity;

            return shell * ( 0.28 + 0.72 * diffuse )
                + highlights
                + dsnDragonEggGlow * ( rim * 0.5 + cracks * dsnDragonEggGlowIntensity * 0.35 );
        }`;

    static create() {
        const material = new DiceMaterial(
            "taxicrabb-dice.pocket_dragon_egg",
            "Pocket Dragon Egg",
            "Taxicrabb Dice"
        )
            .setBase("physical", {
                metalness: 0.12,
                roughness: 0.24,
                clearcoat: 0.8,
                clearcoatRoughness: 0.08
            })
            .setFallback("glass")
            .setAnimated()
            .setWeight(2);

        material.addSettingColor({
            id: "shellColor",
            name: "Shell color",
            defaultValue: "#7d3fe8",
            uniform: "dsnDragonEggColor"
        });
        material.addSettingColor({
            id: "glowColor",
            name: "Glow color",
            defaultValue: "#ff9d35",
            uniform: "dsnDragonEggGlow"
        });
        material.addSettingRange({
            id: "glowIntensity",
            name: "Glow intensity",
            defaultValue: 1,
            min: 0,
            max: 3,
            step: 0.1,
            uniform: "dsnDragonEggGlowIntensity"
        });
        material.addSettingRange({
            id: "specularity",
            name: "Specularity",
            defaultValue: 0.65,
            min: 0,
            max: 1,
            step: 0.05,
            uniform: "dsnDragonEggSpecularity"
        });
        material.addSettingRange({
            id: "scaleSize",
            name: "Scale size",
            defaultValue: 10,
            min: 0.1,
            max: 100,
            step: 0.1,
            uniform: "dsnDragonEggScaleSize"
        });
        material.addSettingRange({
            id: "bumpIntensity",
            name: "Scale relief",
            defaultValue: 5,
            min: 0,
            max: 25,
            step: 0.1,
            uniform: "dsnDragonEggBumpIntensity"
        });

        material.registerBeforeShaderCompileCallback(shader => {
            shader.uniforms.dsnDragonEggTime = game.dice3d.uniforms.time;

            shader.vertexShader = shader.vertexShader
                .replace("#include <common>", `#include <common>${PocketDragonEgg.VERTEX_DECLARATIONS}`)
                .replace("#include <begin_vertex>", /* glsl */`#include <begin_vertex>
                    vDsnDragonEggPosition = position;`)
                .replace("#include <project_vertex>", /* glsl */`#include <project_vertex>
                    vDsnDragonEggRay = transpose( mat3( modelViewMatrix ) ) * mvPosition.xyz;`);

            shader.fragmentShader = shader.fragmentShader
                .replace("#include <common>", `#include <common>
                    ${PocketDragonEgg.FRAGMENT_DECLARATIONS}`)
                .replace("#include <map_fragment>", /* glsl */`#include <map_fragment>
                    float dsnDragonEggOnLabel = smoothstep( -0.05, 0.05, diceLabelOutline() );
                    diffuseColor.rgb = mix( diffuseColor.rgb * 0.18, diffuseColor.rgb, dsnDragonEggOnLabel );`)
                .replace("#include <emissivemap_fragment>", /* glsl */`#include <emissivemap_fragment>
                    if ( ! diceGlowPass() ) {
                        totalEmissiveRadiance += dsnDragonEgg() * ( 1.0 - dsnDragonEggOnLabel );
                    }`);
        });

        return material;
    }
}
