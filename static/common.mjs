export const FrameType = {
  REGISTER: 0x00,
  UPDATEPOS: 0x01,
  DISCONNECT: 0x02
};

export class Player {
  constructor(id, x, y) {
    this._id = id;
    this._x = x;
    this._y = y;
  }

  get x() { return this._x; }
  get y() { return this._y; }
  get id() { return this._id; }

  set x(newX) {this._x = newX};
  set y(newY) {this._y = newY};
  set id(newId) {this._id = newId};
};
