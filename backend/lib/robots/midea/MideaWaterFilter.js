const MAX_CAPACITY = 9999; // liters

/**
 * A water filter that isn't part of the dock, so all there is to know about it is how much water was used since it
 * was replaced
 */
class MideaWaterFilter {
    /**
     * @param {object} options
     * @param {{get: () => any, set: (value: any) => void}} options.store
     * @param {import("./MideaWaterUsageTracker")} options.waterUsageTracker
     */
    constructor(options) {
        this.store = options.store;
        this.waterUsageTracker = options.waterUsageTracker;
    }

    /**
     * @returns {number} in liters, 0 = no filter
     */
    getCapacity() {
        return this.store.get()?.capacity ?? 0;
    }

    /**
     * The used amount is kept, so that correcting the capacity or turning this off and on again doesn't lose it
     *
     * @param {number} capacity in liters, 0 = no filter
     */
    setCapacity(capacity) {
        if (!Number.isInteger(capacity) || capacity < 0 || capacity > MAX_CAPACITY) {
            throw new Error(`The capacity has to be a whole number of liters between 0 and ${MAX_CAPACITY}`);
        }

        this.store.set({
            capacity: capacity,
            totalWhenReplaced: this.store.get()?.totalWhenReplaced ?? this.waterUsageTracker.getTotal()
        });
    }

    /**
     * @returns {number} in liters
     */
    getRemaining() {
        const used = (this.waterUsageTracker.getTotal() - (this.store.get()?.totalWhenReplaced ?? 0)) / 1000;

        return Math.max(0, Math.round((this.getCapacity() - used) * 10) / 10);
    }

    replace() {
        this.store.set({
            capacity: this.getCapacity(),
            totalWhenReplaced: this.waterUsageTracker.getTotal()
        });
    }
}

module.exports = MideaWaterFilter;
