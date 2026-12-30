// Reads the operators' GTFS-realtime answer (protocol buffers) into plain objects. Only what the measurement needs: the label and the
// number plate of a vehicle (fields 2 and 3 of VehicleDescriptor) are skipped here and never leave this function.
const read = (buf, shape) => {
  const out = {}; let i = 0;
  const varint = () => { let v = 0n, s = 0n, b; do { b = buf[i++]; v |= BigInt(b & 127) << s; s += 7n; } while (b & 128); return v; };
  while (i < buf.length) {
    const key = Number(varint()), field = key >> 3, wire = key & 7, want = shape[field]; let value;
    if (wire === 0) { const v = varint(); value = Number(BigInt.asIntN(64, v)); }
    else if (wire === 1) { value = buf.readDoubleLE(i); i += 8; }
    else if (wire === 5) { value = want?.[1] === 'float' ? buf.readFloatLE(i) : buf.readInt32LE(i); i += 4; }
    else if (wire === 2) { const n = Number(varint()), part = buf.subarray(i, i + n); i += n; value = !want ? null : typeof want[1] === 'object' ? read(part, want[1]) : part.toString('utf8'); }
    else throw Error('wire type ' + wire);
    if (!want) continue;
    if (want[2]) (out[want[0]] ??= []).push(value); else out[want[0]] = value;
  }
  return out;
};
const TRIP = {1: ['trip_id', 'string'], 2: ['start_time', 'string'], 3: ['start_date', 'string'], 4: ['relationship'], 5: ['route_id', 'string'], 6: ['direction']};
const VEHICLE = {1: ['id', 'string']};                                            // 2 label and 3 license_plate: not read
const EVENT = {1: ['delay'], 2: ['time']};
const UPDATE = {1: ['seq'], 2: ['arrival', EVENT], 3: ['departure', EVENT], 4: ['stop_id', 'string'], 5: ['relationship']};
const TRIP_UPDATE = {1: ['trip', TRIP], 2: ['stops', UPDATE, true], 3: ['vehicle', VEHICLE], 4: ['timestamp'], 5: ['delay']};
const POSITION = {1: ['lat', 'float'], 2: ['lon', 'float'], 3: ['bearing', 'float'], 5: ['speed', 'float']};
const VEHICLE_POSITION = {1: ['trip', TRIP], 2: ['position', POSITION], 3: ['seq'], 4: ['status'], 5: ['timestamp'], 7: ['stop_id', 'string'], 8: ['vehicle', VEHICLE]};
const ENTITY = {1: ['id', 'string'], 2: ['deleted'], 3: ['trip_update', TRIP_UPDATE], 4: ['vehicle', VEHICLE_POSITION]};
const FEED = {1: ['header', {1: ['version', 'string'], 2: ['incrementality'], 3: ['timestamp']}], 2: ['entities', ENTITY, true]};
exports.decode = buf => read(buf, FEED);
