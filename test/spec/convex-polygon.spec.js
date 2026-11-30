describe("Polygon geometry", function() {

    var square = Physics.geometry('convex-polygon', {
            vertices: [
                { x: 5, y: 5 },
                { x: 5, y: 0 },
                { x: 0, y: 0 },
                { x: 0, y: 5 }
            ]
        })
        ,triangle = Physics.geometry('convex-polygon', {
            vertices: [
                { x: 5, y: 5 },
                { x: 5, y: 0 },
                { x: 0, y: 0 }
            ]
        })
        ,poly = Physics.geometry('convex-polygon', {
            vertices: [
                { x: 1, y: 0 },
                { x: 0.5, y: -0.5 },
                { x: -0.5, y: -0.5 },
                { x: -1, y: 0 },
                { x: 0, y: 1 }
            ]
        })
        ;

    it("polygons must have vertices defined", function(){

        var create = function(){
            Physics.geometry('convex-polygon');
        };

        expect( create ).toThrow();
    });

    it("check centroid repositioning", function() {

        var verts = square.vertices;

        expect( verts[0].get(0) ).toEqual( 2.5 );
        expect( verts[0].get(1) ).toEqual( 2.5 );
        expect( verts[1].get(0) ).toEqual( 2.5 );
        expect( verts[1].get(1) ).toEqual( -2.5 );
        expect( verts[2].get(0) ).toEqual( -2.5 );
        expect( verts[2].get(1) ).toEqual( -2.5 );
        expect( verts[3].get(0) ).toEqual( -2.5 );
        expect( verts[3].get(1) ).toEqual( 2.5 );
    });

    it("check farthest hull points pentagon", function() {

        var dir = Physics.vector()
            ,pt
            ;

        dir.set(1, 0.1);
        pt = poly.getFarthestHullPoint( dir );
        expect( pt.get(0) ).toEqual( poly.vertices[ 0 ].get(0) );
        expect( pt.get(1) ).toEqual( poly.vertices[ 0 ].get(1) );

        dir.set(0.1, 1);
        pt = poly.getFarthestHullPoint( dir );
        expect( pt.get(0) ).toEqual( poly.vertices[ 4 ].get(0) );
        expect( pt.get(1) ).toEqual( poly.vertices[ 4 ].get(1) );

        dir.set(0.1, -1);
        pt = poly.getFarthestHullPoint( dir );
        expect( pt.get(0) ).toEqual( poly.vertices[ 1 ].get(0) );
        expect( pt.get(1) ).toEqual( poly.vertices[ 1 ].get(1) );

        dir.set(-0.1, -1);
        pt = poly.getFarthestHullPoint( dir );
        expect( pt.get(0) ).toEqual( poly.vertices[ 2 ].get(0) );
        expect( pt.get(1) ).toEqual( poly.vertices[ 2 ].get(1) );
    });

    it("check farthest hull points triangle", function() {

        var dir = Physics.vector()
            ,pt
            ;

        dir.set(1, -0.1);
        pt = triangle.getFarthestHullPoint( dir );
        expect( pt.get(0) ).toEqual( triangle.vertices[ 1 ].get(0) );
        expect( pt.get(1) ).toEqual( triangle.vertices[ 1 ].get(1) );

        dir.set(1, 1);
        pt = triangle.getFarthestHullPoint( dir );
        expect( pt.get(0) ).toEqual( triangle.vertices[ 0 ].get(0) );
        expect( pt.get(1) ).toEqual( triangle.vertices[ 0 ].get(1) );

        dir.set(-1, -0.1);
        pt = triangle.getFarthestHullPoint( dir );
        expect( pt.get(0) ).toEqual( triangle.vertices[ 2 ].get(0) );
        expect( pt.get(1) ).toEqual( triangle.vertices[ 2 ].get(1) );
    });


    it("check aabb", function() {
        
        var aabb = poly.aabb();

        expect( aabb.hw ).toEqual( 1 );
        expect( aabb.hh ).toEqual( 1.5 / 2 );
    });

    it("should return correct vertices for getFarthestHullPoint", function(){
        var shape = Physics.geometry('convex-polygon',{
            vertices: [
                { x:0, y:242 },
                { x:300, y:242.01 },
                { x:150, y:45 }
            ]
        });

        var vertex = shape.getFarthestHullPoint( Physics.vector(1, 0) );
        expect( vertex.equals(shape.vertices[1]) ).toBe( true );

        vertex = shape.getFarthestHullPoint( Physics.vector(-1, 0) );
        expect( vertex.equals(shape.vertices[0]) ).toBe( true );

        vertex = shape.getFarthestHullPoint( Physics.vector(0, 1) );
        expect( vertex.equals(shape.vertices[1]) ).toBe( true );

        vertex = shape.getFarthestHullPoint( Physics.vector(0, -1) );
        expect( vertex.equals(shape.vertices[2]) ).toBe( true );
    });

    it("mirrored polygon hull and core points should be symmetric", function(){
        // Four-point polygon (trapezoid) and its mirror across y-axis
        var cwGeo = Physics.geometry('convex-polygon', {
            vertices: [
                { x: 50, y: 0 },
                { x: 25, y: -10 },
                { x: -25, y: -10 },
                { x: -50, y: 0 }
            ]
        });

        var mirGeo = Physics.geometry('convex-polygon', {
            vertices: [
                { x: -50, y: 0 },
                { x: -25, y: -10 },
                { x: 25, y: -10 },
                { x: 50, y: 0 }
            ]
        });

        // Verify areas have opposite signs (CW vs CCW)
        expect( cwGeo._area ).toBeGreaterThan( 0 );
        expect( mirGeo._area ).toBeLessThan( 0 );

        var dirs = [
            Physics.vector(1, 0),
            Physics.vector(0, 1),
            Physics.vector(-1, 0),
            Physics.vector(0, -1),
            Physics.vector(0.1, -1),
            Physics.vector(-0.1, 1)
        ];

        var cwPt, mirPt, cwCore, mirCore;

        for (var d = 0; d < dirs.length; d++) {
            var dir = dirs[d];

            // Hull points: mirrored geometry should return mirrored x, same y
            cwPt = cwGeo.getFarthestHullPoint( dir.clone() );
            mirPt = mirGeo.getFarthestHullPoint( dir.clone() );
            expect( mirPt.get(0) ).toBeCloseTo( -cwPt.get(0), 10 );
            expect( mirPt.get(1) ).toBeCloseTo( cwPt.get(1), 10 );

            // Core points (with margin): same symmetry
            cwCore = Physics.vector();
            mirCore = Physics.vector();
            cwGeo.getFarthestCorePoint( dir.clone(), cwCore, 2.0 );
            mirGeo.getFarthestCorePoint( dir.clone(), mirCore, 2.0 );
            expect( mirCore.get(0) ).toBeCloseTo( -cwCore.get(0), 10 );
            expect( mirCore.get(1) ).toBeCloseTo( cwCore.get(1), 10 );
        }
    });

    it("mirrored polygon contact normal should point away from bodyB", function(){
        // Create a character (circle) above a platform and verify the
        // collision normal consistently points from bodyA toward bodyB.
        var charBody = Physics.body('circle', { x: 0, y: 270, radius: 20, treatment: 'dynamic' });
        charBody.state.pos.set(0, 282); // overlapping the platform below

        function getCollisionNormal(vertices, label) {
            var platBody = Physics.body('convex-polygon', {
                x: 0, y: 300, vertices: vertices, treatment: 'static'
            });

            var tA = new Physics.transform();
            var tB = new Physics.transform();
            tA.setRotation(0).setTranslation(charBody.state.pos);
            tB.setRotation(0).setTranslation(platBody.state.pos);

            var vA = Physics.vector(), vB = Physics.vector();
            var d = Physics.vector().clone(charBody.state.pos).vsub(platBody.state.pos);

            // Overlap check (hull)
            var supportFn = function(searchDir) {
                searchDir.rotateInv(tA);
                charBody.geometry.getFarthestHullPoint(searchDir, vA);
                vA.vadd(charBody.offset).transform(tA);
                searchDir.rotate(tA).rotateInv(tB).negate();
                platBody.geometry.getFarthestHullPoint(searchDir, vB);
                vB.vadd(platBody.offset).transform(tB);
                searchDir.negate().rotate(tB);
                return { a: {x:vA._[0],y:vA._[1]}, b: {x:vB._[0],y:vB._[1]},
                         pt: {x:vA._[0]-vB._[0],y:vA._[1]-vB._[1]} };
            };

            var result = Physics.gjk(supportFn, d, true);
            if (!result.overlap) return null;

            // Distance query (core) — margin never exceeds half-dimension
            var dimA = Math.min(charBody.aabb().hw, charBody.aabb().hh);
            var dimB = Math.min(platBody.aabb().hw, platBody.aabb().hh);
            var inc = 1e-2 * Math.min(dimA || 1, dimB || 1);
            var marginA = 0, marginB = 0;

            while (true) {
                if (marginA + inc < dimA) marginA += inc;
                if (marginB + inc < dimB) marginB += inc;

                var coreSupport = function(searchDir) {
                    searchDir.rotateInv(tA);
                    charBody.geometry.getFarthestCorePoint(searchDir, vA, marginA);
                    vA.vadd(charBody.offset).transform(tA);
                    searchDir.rotate(tA).rotateInv(tB).negate();
                    platBody.geometry.getFarthestCorePoint(searchDir, vB, marginB);
                    vB.vadd(platBody.offset).transform(tB);
                    searchDir.negate().rotate(tB);
                    return { a: {x:vA._[0],y:vA._[1]}, b: {x:vB._[0],y:vB._[1]},
                             pt: {x:vA._[0]-vB._[0],y:vA._[1]-vB._[1]} };
                };

                result = Physics.gjk(coreSupport, d);
                if ((!result.overlap && result.distance !== 0) ||
                    (marginA + inc >= dimA && marginB + inc >= dimB)) break;
            }

            if (!result.overlap && result.closest) {
                var ca = result.closest.a, cb = result.closest.b;
                var nx = cb.x - ca.x, ny = cb.y - ca.y;
                var nl = Math.sqrt(nx*nx + ny*ny);
                return { nx: nx/nl, ny: ny/nl, overlap: (marginA + marginB) - result.distance };
            }
            return null;
        }

        var cwResult = getCollisionNormal([
            { x: 200, y: 0 }, { x: 150, y: -50 },
            { x: -150, y: -50 }, { x: -200, y: 0 }
        ], 'CW');

        var mirResult = getCollisionNormal([
            { x: -200, y: 0 }, { x: -150, y: -50 },
            { x: 150, y: -50 }, { x: 200, y: 0 }
        ], 'MIR');

        // Both should have valid results
        expect( cwResult ).not.toBeNull();
        expect( mirResult ).not.toBeNull();

        // Normal should point upward (from character below toward platform above)
        expect( cwResult.ny ).toBeGreaterThan( 0 );
        expect( mirResult.ny ).toBeGreaterThan( 0 );

        // x-components should be mirror-symmetric: cw.nx ≈ -mir.nx
        expect( mirResult.nx ).toBeCloseTo( -cwResult.nx, 8 );
        expect( mirResult.ny ).toBeCloseTo( cwResult.ny, 8 );

        // Overlap distances should match
        expect( mirResult.overlap ).toBeCloseTo( cwResult.overlap, 6 );
    });
});
