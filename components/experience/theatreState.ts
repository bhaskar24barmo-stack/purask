/**
 * Baked Theatre.js project state for PURASK's single continuous camera journey.
 * Sequence duration: 10 seconds (mapped linearly from scrollProgress 0.0 -> 1.0).
 *
 * Stages:
 * - 0.0s (0.00): STAGE 01 — DISTANT INTRO (z = 16)
 * - 2.2s (0.22): STAGE 02 — HERO PRODUCT (z = -24)
 * - 5.0s (0.50): STAGE 03 — PRODUCT EXPLORATION ORBIT (x = 3.8, z = -58)
 * - 7.5s (0.75): STAGE 04 — COLLECTION REVEAL (x = -1.6, z = -114)
 * - 10.0s (1.00): STAGE 05 — FINAL DESTINATION / SHOWROOM (x = 0, z = -144)
 */
export const PURASK_THEATRE_STATE = {
  sheetsById: {
    CameraJourney: {
      staticOverrides: {
        byObject: {},
      },
      sequence: {
        subUnitsPerUnit: 30,
        length: 10,
        type: "PositionalSequence",
        tracksByObject: {
          CameraRig: {
            trackData: {
              posX: {
                type: "BasicKeyframedTrack",
                __debugName: "CameraRig:posX",
                keyframes: [
                  { id: "kx0", position: 0, connectedRight: true, handles: [0.5, 1, 0.5, 0], value: 0 },
                  { id: "kx1", position: 2.2, connectedRight: true, handles: [0.5, 1, 0.5, 0], value: -2.4 },
                  { id: "kx2", position: 5.0, connectedRight: true, handles: [0.5, 1, 0.5, 0], value: 3.6 },
                  { id: "kx3", position: 7.5, connectedRight: true, handles: [0.5, 1, 0.5, 0], value: -1.8 },
                  { id: "kx4", position: 10, connectedRight: false, handles: [0.5, 1, 0.5, 0], value: 0 },
                ],
              },
              posY: {
                type: "BasicKeyframedTrack",
                __debugName: "CameraRig:posY",
                keyframes: [
                  { id: "ky0", position: 0, connectedRight: true, handles: [0.5, 1, 0.5, 0], value: 1.2 },
                  { id: "ky1", position: 2.2, connectedRight: true, handles: [0.5, 1, 0.5, 0], value: 0.75 },
                  { id: "ky2", position: 5.0, connectedRight: true, handles: [0.5, 1, 0.5, 0], value: 0.95 },
                  { id: "ky3", position: 7.5, connectedRight: true, handles: [0.5, 1, 0.5, 0], value: 0.85 },
                  { id: "ky4", position: 10, connectedRight: false, handles: [0.5, 1, 0.5, 0], value: 0.65 },
                ],
              },
              posZ: {
                type: "BasicKeyframedTrack",
                __debugName: "CameraRig:posZ",
                keyframes: [
                  { id: "kz0", position: 0, connectedRight: true, handles: [0.5, 1, 0.5, 0], value: 6.2 },
                  { id: "kz1", position: 2.2, connectedRight: true, handles: [0.5, 1, 0.5, 0], value: -24 },
                  { id: "kz2", position: 5.0, connectedRight: true, handles: [0.5, 1, 0.5, 0], value: -58 },
                  { id: "kz3", position: 7.5, connectedRight: true, handles: [0.5, 1, 0.5, 0], value: -114 },
                  { id: "kz4", position: 10, connectedRight: false, handles: [0.5, 1, 0.5, 0], value: -144 },
                ],
              },
              lookX: {
                type: "BasicKeyframedTrack",
                __debugName: "CameraRig:lookX",
                keyframes: [
                  { id: "lx0", position: 0, connectedRight: true, handles: [0.5, 1, 0.5, 0], value: 0 },
                  { id: "lx1", position: 2.2, connectedRight: true, handles: [0.5, 1, 0.5, 0], value: 0 },
                  { id: "lx2", position: 5.0, connectedRight: true, handles: [0.5, 1, 0.5, 0], value: 0 },
                  { id: "lx3", position: 7.5, connectedRight: true, handles: [0.5, 1, 0.5, 0], value: 0 },
                  { id: "lx4", position: 10, connectedRight: false, handles: [0.5, 1, 0.5, 0], value: 0 },
                ],
              },
              lookY: {
                type: "BasicKeyframedTrack",
                __debugName: "CameraRig:lookY",
                keyframes: [
                  { id: "ly0", position: 0, connectedRight: true, handles: [0.5, 1, 0.5, 0], value: 0.45 },
                  { id: "ly1", position: 2.2, connectedRight: true, handles: [0.5, 1, 0.5, 0], value: 0.35 },
                  { id: "ly2", position: 5.0, connectedRight: true, handles: [0.5, 1, 0.5, 0], value: 0.3 },
                  { id: "ly3", position: 7.5, connectedRight: true, handles: [0.5, 1, 0.5, 0], value: 0.3 },
                  { id: "ly4", position: 10, connectedRight: false, handles: [0.5, 1, 0.5, 0], value: 0.35 },
                ],
              },
              lookZ: {
                type: "BasicKeyframedTrack",
                __debugName: "CameraRig:lookZ",
                keyframes: [
                  { id: "lz0", position: 0, connectedRight: true, handles: [0.5, 1, 0.5, 0], value: -4 },
                  { id: "lz1", position: 2.2, connectedRight: true, handles: [0.5, 1, 0.5, 0], value: -34 },
                  { id: "lz2", position: 5.0, connectedRight: true, handles: [0.5, 1, 0.5, 0], value: -64 },
                  { id: "lz3", position: 7.5, connectedRight: true, handles: [0.5, 1, 0.5, 0], value: -122 },
                  { id: "lz4", position: 10, connectedRight: false, handles: [0.5, 1, 0.5, 0], value: -154 },
                ],
              },
            },
            trackIdByPropPath: {
              '["posX"]': "posX",
              '["posY"]': "posY",
              '["posZ"]': "posZ",
              '["lookX"]': "lookX",
              '["lookY"]': "lookY",
              '["lookZ"]': "lookZ",
            },
          },
        },
      },
    },
  },
  definitionVersion: "0.4.0",
  revisionHistory: ["purask-v1"],
};
