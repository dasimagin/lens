// Fill the packed Vec3f and Color vectors directly in the FlatBuffer.
#include <math.h>
#include <stdint.h>

void waves(float *xyz, uint8_t *rgba, int side, double t) {
    // Precompute the four wave fronts along the grid and its diagonals.
    float x[side], y[side], diagonal[2 * side], cross[2 * side];
    const float step = 26.0f / (side - 1);
    for (int i = 0; i < 2 * side; ++i) {
        const double u = i * step;
        if (i < side) {
            x[i] = 0.83 * sin(0.96 * u - 1.38 * t);
            y[i] = 0.58 * sin(1.25 * u + 1.67 * t);
        }
        diagonal[i] = 0.42 * cos(0.61 * u - 1.13 * t);
        cross[i] = 0.24 * sin(1.65 * u + 1.91 * t);
    }
    for (int j = 0; j < side; ++j) {
        for (int i = 0; i < side; ++i) {
            float z = x[i] + y[j] + diagonal[i + j] + cross[side + i - j];
            float h = (z + 2.1f) / 4.2f;
            float foam = h * h * h * h;
            *xyz++ = i * step - 13;
            *xyz++ = j * step - 13;
            *xyz++ = z;
            *rgba++ = 22 + 230 * foam;
            *rgba++ = 48 + 200 * h;
            *rgba++ = 121 + 130 * h;
            *rgba++ = 255;
        }
    }
}
