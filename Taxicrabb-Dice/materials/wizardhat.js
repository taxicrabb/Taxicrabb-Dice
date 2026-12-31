import { DiceMaterial } from '../../dice-so-nice/api.js';

export class PocketWizardHat {
    static VERTEX_DECLARATIONS = /* glsl */`
        varying vec3 vDsnWizardHatPosition;
        varying vec3 vDsnWizardHatRay;`;

    static FRAGMENT_DECLARATIONS = /* glsl */`
        uniform vec3 dsnWizardHatColor;
        uniform vec3 dsnWizardHatGlow;
        uniform float dsnWizardHatIntensity;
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
            // Keep the hat at the same relative scale as the original d20 effect.
            vec3 origin = vDsnWizardHatPosition / diceSize() * 1.068;
            vec3 ray = normalize( vDsnWizardHatRay );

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

            // Subtle fabric grain and a contrasting ribbon define the hat's materials.
            float grain = sin( hit.x * 82.0 ) * sin( hit.y * 74.0 )
                * sin( hit.z * 68.0 );
            float weave = smoothstep( 0.72, 0.96, grain );
            vec3 fabric = dsnWizardHatColor * ( 0.94 - weave * 0.08 );
            float ribbon = smoothstep( -0.115, -0.095, hit.y )
                * ( 1.0 - smoothstep( -0.055, -0.035, hit.y ) );
            fabric = mix( fabric, fabric * vec3( 0.48, 0.58, 1.30 ), ribbon );

            // A small front buckle and star make the pointed silhouette read as a wizard hat.
            vec2 bucklePosition = vec2( abs( hit.x ), abs( hit.y + 0.075 ) );
            float buckleOuter = max( bucklePosition.x - 0.045, bucklePosition.y - 0.029 );
            float buckleInner = max( bucklePosition.x - 0.029, bucklePosition.y - 0.013 );
            float buckleFrame = ( 1.0 - smoothstep( -0.002, 0.002, buckleOuter ) )
                * smoothstep( -0.002, 0.002, buckleInner )
                * smoothstep( 0.20, 0.23, hit.z );

            vec2 starPosition = hit.xy - vec2( 0.0, 0.10 );
            float starAngle = atan( starPosition.y, starPosition.x );
            float starBoundary = mix( 0.012, 0.036, 0.5 + 0.5 * cos( starAngle * 5.0 ) );
            float star = ( 1.0 - smoothstep( starBoundary - 0.002,
                starBoundary + 0.002, length( starPosition ) ) )
                * smoothstep( 0.11, 0.15, hit.z );
            fabric = mix( fabric, vec3( 1.0, 0.62, 0.18 ), max( buckleFrame, star ) );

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
            name: "Hat color",
            defaultValue: "#6341a5",
            uniform: "dsnWizardHatColor"
        });
        material.addSettingColor({
            id: "glow",
            name: "Glow color",
            defaultValue: "#67d9ff",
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

        material.registerBeforeShaderCompileCallback(shader => {
            shader.uniforms.dsnWizardHatTime = game.dice3d.uniforms.time;

            shader.vertexShader = shader.vertexShader
                .replace("#include <common>", `#include <common>${PocketWizardHat.VERTEX_DECLARATIONS}`)
                .replace("#include <begin_vertex>", /* glsl */`#include <begin_vertex>
                    vDsnWizardHatPosition = position;`)
                .replace("#include <project_vertex>", /* glsl */`#include <project_vertex>
                    vDsnWizardHatRay = transpose( mat3( modelViewMatrix ) ) * mvPosition.xyz;`);

            shader.fragmentShader = shader.fragmentShader
                .replace("#include <common>", `#include <common>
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
