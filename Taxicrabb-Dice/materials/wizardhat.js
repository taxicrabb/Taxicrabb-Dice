import { DiceMaterial } from '../../dice-so-nice/api.js';

export class PocketWizardHat {
    static VERTEX_DECLARATIONS = /* glsl */`
        varying vec3 vDsnWizardHatPosition;
        varying vec3 vDsnWizardHatRay;
        varying vec3 vDsnWizardHatScreenDirection;`;

    static FRAGMENT_DECLARATIONS = /* glsl */`
        uniform vec3 dsnWizardHatColor;
        uniform vec3 dsnWizardHatGlow;
        uniform float dsnWizardHatIntensity;
        uniform float dsnWizardHatTime;

        varying vec3 vDsnWizardHatPosition;
        varying vec3 vDsnWizardHatRay;
        varying vec3 vDsnWizardHatScreenDirection;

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

        float dsnWizardHatStars( vec2 uv, float scale, float threshold, float size ) {
            vec2 grid = uv * scale;
            vec2 cell = floor( grid );
            vec2 local = fract( grid ) - 0.5;
            float seed = dsnWizardHatHash( cell );
            vec2 center = vec2(
                dsnWizardHatHash( cell + vec2( 13.7, 7.1 ) ),
                dsnWizardHatHash( cell + vec2( 5.3, 19.9 ) )
            ) * 0.72 - 0.36;
            float radius = size * mix( 0.55, 1.35, dsnWizardHatHash( cell + 31.4 ) );
            float star = 1.0 - smoothstep( radius * 0.35, radius, length( local - center ) );
            return star * step( threshold, seed );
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

        vec3 dsnWizardHatRotateY( vec3 p, float angle ) {
            float c = cos( angle );
            float s = sin( angle );
            return vec3( c * p.x - s * p.z, p.y, s * p.x + c * p.z );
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
            vec3 pointDirection = normalize( vDsnWizardHatScreenDirection );
            vec3 reference = abs( pointDirection.z ) < 0.99
                ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
            vec3 right = normalize( cross( pointDirection, reference ) );
            vec3 forward = normalize( cross( right, pointDirection ) );
            mat3 hatBasis = mat3( right, pointDirection, forward );

            // Point the hat to the screen's upper right and scale it smaller on d4s.
            vec3 origin = transpose( hatBasis ) * vDsnWizardHatPosition
                / diceSize() * 1.068 * DSN_WIZARD_HAT_SCALE;
            vec3 ray = transpose( hatBasis ) * normalize( vDsnWizardHatRay );

            // Rotate the hat slowly inside the die.
            float spin = dsnWizardHatTime * 0.22;
            origin = dsnWizardHatRotateY( origin, spin );
            ray = dsnWizardHatRotateY( ray, spin );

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

            // Layered star fields shift at different depths for a parallax effect.
            vec2 starUv = hit.xy + hit.z * vec2( 0.35, 0.18 );
            vec2 viewShift = ray.xy * 0.12;
            float farStars = dsnWizardHatStars(
                starUv + viewShift * 0.25 + vec2( dsnWizardHatTime * 0.004, 0.0 ),
                34.0, 0.91, 0.045
            );
            float midStars = dsnWizardHatStars(
                starUv + viewShift * 0.65 + vec2( -dsnWizardHatTime * 0.007, dsnWizardHatTime * 0.003 ),
                52.0, 0.88, 0.035
            );
            float nearStars = dsnWizardHatStars(
                starUv + viewShift + vec2( dsnWizardHatTime * 0.011, -dsnWizardHatTime * 0.005 ),
                76.0, 0.94, 0.024
            );
            float stars = farStars * 0.45 + midStars * 0.72 + nearStars;
            vec3 fabric = dsnWizardHatColor * ( 0.72 + 0.08 * sin( hit.y * 9.0 + hit.z * 5.0 ) )
                + dsnWizardHatGlow * stars;

            vec3 specular = dsnWizardHatGlow * pow( max( dot( reflect( -normalize( vec3( 0.4, 0.7, 1.0 ) ), normal ), -ray ), 0.0 ), 18.0 ) * 0.35;

            return dsnWizardHatIntensity * (
                fabric * ( 0.25 + 0.75 * diffuse )
                + specular
                + dsnWizardHatGlow * rim * 0.65
            );
        }`;

    static create() {
        const material = new DiceMaterial("taxicrabb-dice.pocket_wizard_hat", "Pocket Wizard Hat", "Taxicrabb Dice")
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

        material.registerBeforeShaderCompileCallback((shader, _material, diceType) => {
            const hatScale = diceType === "d4" ? "0.85" : "1.0";
            shader.uniforms.dsnWizardHatTime = game.dice3d.uniforms.time;

            shader.vertexShader = shader.vertexShader
                .replace("#include <common>", `#include <common>${PocketWizardHat.VERTEX_DECLARATIONS}`)
                .replace("#include <begin_vertex>", /* glsl */`#include <begin_vertex>
                    vDsnWizardHatPosition = position;`)
                .replace("#include <project_vertex>", /* glsl */`#include <project_vertex>
                    vDsnWizardHatRay = transpose( mat3( modelViewMatrix ) ) * mvPosition.xyz;
                    vDsnWizardHatScreenDirection = transpose( mat3( modelViewMatrix ) )
                        * normalize( vec3( 1.0, 1.0, 0.0 ) );`);

            shader.fragmentShader = shader.fragmentShader
                .replace("#include <common>", `#include <common>
                    #define DSN_WIZARD_HAT_SCALE ${hatScale}
                    ${PocketWizardHat.FRAGMENT_DECLARATIONS}`)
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
