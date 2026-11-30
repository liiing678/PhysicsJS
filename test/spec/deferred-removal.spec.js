describe("Deferred body removal during step", function() {

    it("should let all collision listeners see the same step-start body count", function() {
        var world = Physics({ timestep: 6 });

        var bullet = Physics.body('circle', {
            x: 10, y: 10,
            radius: 20,
            mass: 1
        });

        var target = Physics.body('circle', {
            x: 22, y: 12,
            radius: 15,
            mass: 10,
            treatment: 'static'
        });

        var decoy = Physics.body('circle', {
            x: 24, y: 12,
            radius: 15,
            mass: 10,
            treatment: 'static'
        });

        var sweep = Physics.behavior('sweep-prune');
        var bcd = Physics.behavior('body-collision-detection');
        var bir = Physics.behavior('body-impulse-response');

        world.add([ sweep, bcd, bir, bullet, target, decoy ]);

        var listener1Count = null;
        var listener2Count = null;
        var bulletInListener2 = null;
        var nextFrameCount = null;

        world.on('collisions:detected', function(data) {
            listener1Count = world.getBodies().length;
            world.removeBody(bullet);
        });

        world.on('collisions:detected', function(data) {
            listener2Count = world.getBodies().length;
            bulletInListener2 = world.has(bullet);
        });

        world.step();
        world.step();

        nextFrameCount = world.getBodies().length;

        expect(listener1Count).toBe(3);
        expect(listener2Count).toBe(3);
        expect(bulletInListener2).toBe(true);
        expect(nextFrameCount).toBe(2);
    });

    it("should replay same collision order and confirm next-frame object table", function() {
        var world = Physics({ timestep: 6 });

        var bullet = Physics.body('circle', {
            x: 10, y: 10,
            radius: 20,
            mass: 1
        });

        var target = Physics.body('circle', {
            x: 22, y: 12,
            radius: 15,
            mass: 10,
            treatment: 'static'
        });

        var sweep = Physics.behavior('sweep-prune');
        var bcd = Physics.behavior('body-collision-detection');
        var bir = Physics.behavior('body-impulse-response');

        world.add([ sweep, bcd, bir, bullet, target ]);

        var stepBodies = null;
        var nextStepBodies = null;

        world.on('collisions:detected', function(data) {
            stepBodies = world.getBodies().slice();
            world.removeBody(bullet);
        });

        world.step();
        world.step();

        nextStepBodies = world.getBodies().slice();

        expect(stepBodies.length).toBe(2);
        expect(stepBodies).toContain(bullet);
        expect(stepBodies).toContain(target);
        expect(nextStepBodies.length).toBe(1);
        expect(nextStepBodies).not.toContain(bullet);
        expect(nextStepBodies).toContain(target);
    });

});
