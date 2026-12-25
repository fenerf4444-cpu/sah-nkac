// Lightweight 2D Spatial Hash Grid for O(1) broadphase queries across rendering & physics
(function (root) {
  class SpatialGrid {
    constructor(cellSize = 48) {
      this.cellSize = Math.max(8, cellSize || 48);
      this.cells = new Map();
      this._queryStamp = 0;
      this._entries = [];
    }

    _cellKey(cx, cz) {
      // Pack two signed 16-bit ints safely into one 32-bit integer key
      return ((cx & 0xffff) << 16) | (cz & 0xffff);
    }

    clear() {
      this.cells.clear();
      this._entries.length = 0;
      this._queryStamp = 0;
    }

    insertBox(obj, cx, cz, width, depth) {
      if (!obj) return;
      const hw = Math.max(0, (width || 0) * 0.5);
      const hd = Math.max(0, (depth || 0) * 0.5);
      const minX = cx - hw, maxX = cx + hw;
      const minZ = cz - hd, maxZ = cz + hd;
      const cs = this.cellSize;
      const c0x = Math.floor(minX / cs), c1x = Math.floor(maxX / cs);
      const c0z = Math.floor(minZ / cs), c1z = Math.floor(maxZ / cs);
      const entry = { obj, stamp: 0 };
      this._entries.push(entry);
      for (let x = c0x; x <= c1x; x++) {
        for (let z = c0z; z <= c1z; z++) {
          const k = this._cellKey(x, z);
          let bucket = this.cells.get(k);
          if (!bucket) {
            bucket = [];
            this.cells.set(k, bucket);
          }
          bucket.push(entry);
        }
      }
    }

    insertPoint(obj, x, z, radius = 0) {
      const r = Math.max(0, radius || 0);
      this.insertBox(obj, x, z, r * 2, r * 2);
    }

    query(minX, minZ, maxX, maxZ, out = []) {
      out.length = 0;
      if (this.cells.size === 0) return out;
      const cs = this.cellSize;
      const c0x = Math.floor(minX / cs), c1x = Math.floor(maxX / cs);
      const c0z = Math.floor(minZ / cs), c1z = Math.floor(maxZ / cs);
      this._queryStamp = (this._queryStamp + 1) | 0;
      if (this._queryStamp === 0) {
        for (let i = 0; i < this._entries.length; i++) this._entries[i].stamp = 0;
        this._queryStamp = 1;
      }
      const stamp = this._queryStamp;
      for (let x = c0x; x <= c1x; x++) {
        for (let z = c0z; z <= c1z; z++) {
          const bucket = this.cells.get(this._cellKey(x, z));
          if (!bucket) continue;
          for (let i = 0; i < bucket.length; i++) {
            const entry = bucket[i];
            if (entry.stamp !== stamp) {
              entry.stamp = stamp;
              out.push(entry.obj);
            }
          }
        }
      }
      return out;
    }

    queryRadius(cx, cz, radius, out = []) {
      return this.query(cx - radius, cz - radius, cx + radius, cz + radius, out);
    }
  }

  if (typeof window !== "undefined") window.SpatialGrid = SpatialGrid;
  if (typeof module !== "undefined" && module.exports) module.exports = SpatialGrid;
})(typeof globalThis !== "undefined" ? globalThis : this);
