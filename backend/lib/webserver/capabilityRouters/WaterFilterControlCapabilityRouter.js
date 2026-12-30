const CapabilityRouter = require("./CapabilityRouter");

class WaterFilterControlCapabilityRouter extends CapabilityRouter {
    initRoutes() {
        this.router.get("/", async (req, res) => {
            try {
                res.json({
                    capacity: await this.capability.getCapacity()
                });
            } catch (e) {
                this.sendErrorResponse(req, res, e);
            }
        });

        this.router.put("/", this.validator, async (req, res) => {
            if (req.body.action === "set_capacity" && typeof req.body.value === "number") {
                try {
                    await this.capability.setCapacity(req.body.value);

                    res.sendStatus(200);
                } catch (e) {
                    this.sendErrorResponse(req, res, e);
                }
            } else {
                res.sendStatus(400);
            }
        });
    }
}

module.exports = WaterFilterControlCapabilityRouter;
