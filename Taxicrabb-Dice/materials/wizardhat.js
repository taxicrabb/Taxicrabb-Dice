import { DiceMaterial } from '../../dice-so-nice/api.js';

export class WizardHat {
    static VERTEX_DECLARATIONS = /* glsl */`
        varying vec3 vDsnWizardHatPosition;
        varying vec3 vDsnWizardHatRay;
        varying vec3 vDsnWizardHatScreenDirection;`;

    static FRAGMENT_DECLARATIONS = /* glsl */`
        uniform vec3 dsnWizardHatColor;
        uniform vec3 dsnWizardHatGlow;
        uniform float dsnWizardHatIntensity;
        uniform float dsnWizardHatParticleSize;
        uniform float dsnWizardHatHueVariation;
        uniform float dsnWizardHatTime;

        varying vec3 vDsnWizardHatPosition;
        varying vec3 vDsnWizardHatRay;

        float dsnWizardHatCappedCylinder( vec3 p, float halfHeight, float radius ) {
            vec2 d = vec2( length( p.xz ) - radius, abs( p.y ) - halfHeight );
            return length( max( d, 0.0 ) ) + min( max( d.x, d.y ), 0.0 );
        }

        float dsnWizardHatCappedCone( vec3 p, float halfHeight, float baseRadius, float tipRadius ) {
            vec2 q = vec2( length( p.xz ), p.y );
            vec2 k1 = vec2( tipRadius, halfHeight );
            vec2 k2 = vec2( tipRadius - baseRadius, 2.0 * halfHeight );
            vec2 ca = vec2( q.x - min( q.x, ( q.y < 0.0 ) ? baseRadius : tipRadius ),
                abs( q.y ) - halfHeight );
            vec2 cb = q - k1 + k2 * clamp( dot( k1 - q, k2 ) / dot( k2, k2 ), 0.0, 1.0 );
            float s = ( cb.x < 0.0 && ca.y < 0.0 ) ? -1.0 : 1.0;
            return s * sqrt( min( dot( ca, ca ), dot( cb, cb ) ) );
        }

        float dsnWizardHatRoundBox( vec3 p, vec3 b, float r ) {
            vec3 q = abs( p ) - b;
            return length( max( q, 0.0 ) )
                + min( max( q.x, max( q.y, q.z ) ), 0.0 ) - r;
        }

        float dsnWizardHatHash( vec2 p ) {
            return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 );
        }

        vec3 dsnWizardHatHueShift( vec3 color, float turns ) {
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

        vec3 dsnWizardHatParticles( vec2 uv, float scale, float density, float size ) {
            vec2 grid = uv * scale + vec2( dsnWizardHatTime * 0.035, -dsnWizardHatTime * 0.021 );
            vec2 cell = floor( grid );
            vec2 local = fract( grid ) - 0.5;
            float seed = dsnWizardHatHash( cell );
            float radius = max(
                size * dsnWizardHatParticleSize
                    * mix( 0.65, 1.35, dsnWizardHatHash( cell + 31.4 ) ),
                0.001
            );
            float distanceSquared = dot( local, local );
            float particle = exp( -distanceSquared / ( radius * radius ) );
            float halo = exp( -distanceSquared / ( radius * radius * 8.0 ) );
            float twinkle = 0.55 + 0.45 * sin(
                dsnWizardHatTime * ( 2.5 + 5.0 * dsnWizardHatHash( cell + 17.2 ) )
                    + seed * 40.0
            );
            float contribution = ( particle + halo * 0.12 )
                * step( 1.0 - density, seed ) * twinkle;
            float hueShift = dsnWizardHatHueVariation * 0.1 * ( seed - 0.5 );
            return dsnWizardHatHueShift( dsnWizardHatGlow, hueShift ) * contribution;
        }

        float dsnWizardHatMap( vec3 p ) {
            float brim = dsnWizardHatCappedCylinder(
                p - vec3( 0.0, -0.23, 0.0 ), 0.035, 0.38
            ) - 0.009;

            // A curved, tapered crown gives the hat its tall pointed silhouette.
            vec3 crownPosition = p - vec3( 0.0, 0.10, 0.0 );
            crownPosition.x -= 0.09 * smoothstep( -0.02, 0.43, p.y );
            float crown = dsnWizardHatCappedCone( crownPosition, 0.34, 0.31, 0.012 );

            float hat = min( brim, crown );
            float band = dsnWizardHatCappedCylinder(
                p - vec3( 0.0, -0.075, 0.0 ), 0.035, 0.255
            );
            float buckle = dsnWizardHatRoundBox(
                p - vec3( 0.0, -0.075, 0.249 ), vec3( 0.055, 0.038, 0.012 ), 0.006
            );

            return min( hat, min( band, buckle ) );
        }

        vec3 dsnWizardHatNormal( vec3 p ) {
            const float e = 0.002;
            return normalize( vec3(
                dsnWizardHatMap( p + vec3( e, 0.0, 0.0 ) ) - dsnWizardHatMap( p - vec3( e, 0.0, 0.0 ) ),
                dsnWizardHatMap( p + vec3( 0.0, e, 0.0 ) ) - dsnWizardHatMap( p - vec3( 0.0, e, 0.0 ) ),
                dsnWizardHatMap( p + vec3( 0.0, 0.0, e ) ) - dsnWizardHatMap( p - vec3( 0.0, 0.0, e ) )
            ) );
        }

        vec3 dsnWizardHat() {
            vec3 origin = vDsnWizardHatPosition
                / diceSize() * 1.068 * DSN_WIZARD_HAT_SCALE;
            vec3 ray = normalize( vDsnWizardHatRay );

            // Bound the ray march to a sphere around the hat.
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
                float d = dsnWizardHatMap( p );

                if ( d < 0.002 ) {
                    hit = p;
                    found = true;
                    break;
                }

                t += max( d * 0.8, 0.001 );
            }

            if ( ! found ) return vec3( 0.0 );

            vec3 normal = dsnWizardHatNormal( hit );
            float diffuse = max( dot( normal, normalize( vec3( 0.4, 0.7, 1.0 ) ) ), 0.0 );
            float rim = pow( 1.0 - max( dot( normal, -ray ), 0.0 ), 2.0 );

            // Layered particle fields drift at different depths for a parallax effect.
            vec2 starUv = hit.xy + hit.z * vec2( 0.35, 0.18 );
            vec2 viewShift = ray.xy * 0.12;
            vec3 farParticles = dsnWizardHatParticles(
                starUv + viewShift * 0.25,
                34.0, 0.09, 0.045
            );
            vec3 midParticles = dsnWizardHatParticles(
                starUv + viewShift * 0.65,
                52.0, 0.12, 0.035
            );
            vec3 nearParticles = dsnWizardHatParticles(
                starUv + viewShift,
                76.0, 0.06, 0.024
            );
            vec3 particles = farParticles * 0.45 + midParticles * 0.72 + nearParticles;
            vec3 fabric = dsnWizardHatColor * ( 0.72 + 0.08 * sin( hit.y * 9.0 + hit.z * 5.0 ) )
                + particles;

            vec3 specular = dsnWizardHatGlow * pow( max( dot( reflect( -normalize( vec3( 0.4, 0.7, 1.0 ) ), normal ), -ray ), 0.0 ), 18.0 ) * 0.35;

            return dsnWizardHatIntensity * (
                fabric * ( 0.25 + 0.75 * diffuse )
                + specular
                + dsnWizardHatGlow * rim * 0.65
            );
        }`;

    static create() {
        const material = new DiceMaterial("taxicrabb-dice.wizard_hat", "Wizard Hat", "Taxicrabb Dice")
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
            id: "hatColor",
            name: "Nebula color",
            defaultValue: "#10152f",
            uniform: "dsnWizardHatColor"
        });
        material.addSettingColor({
            id: "glow",
            name: "Glow color",
            defaultValue: "#a99bff",
            uniform: "dsnWizardHatGlow"
        });
        material.addSettingRange({
            id: "intensity",
            name: "Glow intensity",
            defaultValue: 1,
            min: 0,
            max: 2,
            step: 0.1,
            uniform: "dsnWizardHatIntensity"
        });
        material.addSettingRange({
            id: "particleSize",
            name: "Particle size",
            defaultValue: 1,
            min: 0.1,
            max: 100,
            step: 0.1,
            uniform: "dsnWizardHatParticleSize"
        });
        material.addSettingRange({
            id: "hueVariation",
            name: "Particle hue variation",
            defaultValue: 0,
            min: 0,
            max: 10,
            step: 0.1,
            uniform: "dsnWizardHatHueVariation"
        });

        material.registerBeforeShaderCompileCallback((shader, _material, diceType) => {
            const hatScale = diceType === "d4" ? "0.85" : "1.0";
            shader.uniforms.dsnWizardHatTime = game.dice3d.uniforms.time;

            shader.vertexShader = shader.vertexShader
                .replace("#include <common>", `#include <common>${WizardHat.VERTEX_DECLARATIONS}`)
                .replace("#include <begin_vertex>", /* glsl */`#include <begin_vertex>
                    vDsnWizardHatPosition = position;`)
                .replace("#include <project_vertex>", /* glsl */`#include <project_vertex>
                    vDsnWizardHatRay = transpose( mat3( modelViewMatrix ) ) * mvPosition.xyz;`);

            shader.fragmentShader = shader.fragmentShader
                .replace("#include <common>", `#include <common>
                    #define DSN_WIZARD_HAT_SCALE ${hatScale}
                    ${WizardHat.FRAGMENT_DECLARATIONS}`)
                .replace("#include <map_fragment>", /* glsl */`#include <map_fragment>
                    float dsnWizardHatOnLabel = smoothstep( -0.05, 0.05, diceLabelOutline() );
                    diffuseColor.rgb = mix( diffuseColor.rgb * 0.18, diffuseColor.rgb, dsnWizardHatOnLabel );`)
                .replace("#include <emissivemap_fragment>", /* glsl */`#include <emissivemap_fragment>
                    if ( ! diceGlowPass() ) {
                        totalEmissiveRadiance += dsnWizardHat() * ( 1.0 - dsnWizardHatOnLabel );
                    }`);
        });

        return material;
    }
}
