describe('Compound body: replace-child flow', function(){

    var Physics = require('../../');
    var body1, body2, compound;

    // --- helpers -------------------------------------------------------
    function describeCompound(label, c) {
        var aabb = c.aabb();
        return {
            label: label,
            mass: c.mass,
            moi: c.moi,
            nChildren: c.children.length,
            offset: c.offset.clone(),
            aabb: {
                x: aabb.x, y: aabb.y,
                hw: aabb.hw, hh: aabb.hh
            }
        };
    }

    function rotateAndStep(c, angleRad, world) {
        c.state.angular.pos = angleRad;
        if (world) world.step(0);
    }

    // Return moi computed from the geometry tree alone
    function geometryMOI(c) {
        var moi = 0;
        for (var i = 0; i < c.children.length; i++) {
            var b = c.children[i];
            moi += b.moi + b.mass * b.state.pos.normSq();
        }
        return moi;
    }

    // Return COM computed from the body tree alone
    function geometryCOM(c) {
        var cx = 0, cy = 0, M = 0;
        for (var i = 0; i < c.children.length; i++) {
            var b = c.children[i];
            cx += b.state.pos._[0] * b.mass;
            cy += b.state.pos._[1] * b.mass;
            M += b.mass;
        }
        if (M === 0) return { x: 0, y: 0 };
        return { x: cx / M, y: cy / M };
    }

    // --- setup ---------------------------------------------------------
    beforeEach(function(){
        // Two rectangles of equal mass, side by side
        body1 = Physics.body('rectangle', {
            x: -30, y: 0,
            width: 40, height: 20,
            mass: 2
        });
        body2 = Physics.body('rectangle', {
            x: 30, y: 0,
            width: 40, height: 20,
            mass: 2
        });

        compound = Physics.body('compound', {
            children: [body1, body2]
        });
    });

    // ===================================================================
    it('should have two children after construction', function(){
        expect(compound.children.length).toBe(2);
        expect(compound.mass).toBe(4);
        expect(compound.moi).toBeGreaterThan(0);
    });

    // -------------------------------------------------------------------
    it('replaceChild with a longer wing – AABB grows, COM and MOI update', function(){
        var before = describeCompound('before', compound);

        // Create a longer "wing" (wider rectangle) with more mass
        var longWing = Physics.body('rectangle', {
            x: body1.state.pos._[0],
            y: body1.state.pos._[1],
            width: 100,
            height: 20,
            mass: 3           // heavier to shift COM
        });

        compound.replaceChild(body1, longWing);

        var after = describeCompound('after', compound);

        // Mass increased (3 + 2 = 5 vs 4)
        expect(after.mass).toBe(5);

        // AABB half-width should be larger (longer wing extends further left)
        expect(after.aabb.hw).toBeGreaterThan(before.aabb.hw);

        // MOI should have changed (longer shape + different mass → different MOI)
        expect(after.moi).not.toEqual(before.moi);

        // COM shifted because mass distribution changed
        expect(after.offset._[0]).not.toEqual(before.offset._[0]);

        // Sanity: MOI from body tree matches stored moi
        expect(geometryMOI(compound)).toBeCloseTo(after.moi, 5);
    });

    // -------------------------------------------------------------------
    it('replaceChild – AABB, COM and MOI all from the same updated compound', function(){
        var longWing = Physics.body('rectangle', {
            x: body1.state.pos._[0],
            y: body1.state.pos._[1],
            width: 100,
            height: 20,
            mass: 3
        });

        compound.replaceChild(body1, longWing);

        // stored moi == geometry-tree moi
        var fromTree = geometryMOI(compound);
        expect(compound.moi).toBeCloseTo(fromTree, 5);

        // COM: geometry-tree COM should match body offset
        var com = geometryCOM(compound);
        expect(compound.offset._[0]).toBeCloseTo(-com.x, 5);
        expect(compound.offset._[1]).toBeCloseTo(-com.y, 5);

        // AABB: query aabb() and verify it's not cached from before
        var aabb = compound.aabb();
        expect(aabb).toBeDefined();
        expect(aabb.hw).toBeGreaterThan(0);
    });

    // -------------------------------------------------------------------
    it('failed replaceChild (null / no-geometry body) leaves compound unchanged', function(){
        var before = describeCompound('before', compound);

        // null replacement
        compound.replaceChild(body1, null);
        var afterNull = describeCompound('after-null', compound);
        expect(afterNull.mass).toBe(before.mass);
        expect(afterNull.moi).toBe(before.moi);
        expect(afterNull.nChildren).toBe(before.nChildren);
        expect(compound.children[0]).toBe(body1);

        // object without geometry
        compound.replaceChild(body1, { mass: 5 });
        var afterInvalid = describeCompound('after-invalid', compound);
        expect(afterInvalid.mass).toBe(before.mass);
        expect(afterInvalid.moi).toBe(before.moi);
        expect(compound.children[0]).toBe(body1);
    });

    // -------------------------------------------------------------------
    it('failed replaceChild – object still is the old compound', function(){
        var before = describeCompound('before', compound);
        var beforeChildren = compound.children.slice();

        compound.replaceChild(body1, null);
        compound.replaceChild(body1, {});

        // Children unchanged
        expect(compound.children.length).toBe(before.nChildren);
        expect(compound.children[0]).toBe(beforeChildren[0]);
        expect(compound.children[1]).toBe(beforeChildren[1]);

        // Mass, MOI, offset unchanged
        expect(compound.mass).toBe(before.mass);
        expect(compound.moi).toBe(before.moi);
    });

    // -------------------------------------------------------------------
    it('measure AABB and rotation angle before and after replacement', function(){
        var world = Physics({ timestep: 1 });
        world.add(compound);

        var angleRad = Math.PI / 6; // 30 degrees

        // --- before ---
        compound.state.angular.pos = angleRad;
        world.step(0);
        var aabbBefore = compound.aabb();

        var longWing = Physics.body('rectangle', {
            x: body1.state.pos._[0],
            y: body1.state.pos._[1],
            width: 100,
            height: 20,
            mass: 3
        });

        compound.replaceChild(body1, longWing);

        // --- after ---
        compound.state.angular.pos = angleRad;
        world.step(0);
        var aabbAfter = compound.aabb();

        // The AABB should be wider after the longer wing
        expect(aabbAfter.hw).toBeGreaterThan(aabbBefore.hw);

        // Rotation angle preserved
        expect(compound.state.angular.pos).toBeCloseTo(angleRad, 5);

        // Geometry-based MOI should match stored MOI after rotation + replacement
        compound.recalc();
        expect(compound.moi).toBeCloseTo(geometryMOI(compound), 5);
    });

    // -------------------------------------------------------------------
    it('removeChild – full rebuild of mass, COM, MOI, geometry', function(){
        compound.removeChild(body1);

        expect(compound.children.length).toBe(1);
        expect(compound.children[0]).toBe(body2);
        expect(compound.mass).toBe(body2.mass);

        // MOI from tree should match
        compound.recalc();
        expect(compound.moi).toBeCloseTo(geometryMOI(compound), 5);
    });
});
