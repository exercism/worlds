#pragma once

#include <stdbool.h>
#include <stdlib.h>
#include <string.h>

#include "interop.h"

// Each function is a macro, so that __LINE__ is the line of the code that calls it.

// void move_left(void)
#define move_left() ((void)exec_interop("move_left", __LINE__, ""))

// void move_right(void)
#define move_right() ((void)exec_interop("move_right", __LINE__, ""))

// void shoot(void)
#define shoot() ((void)exec_interop("shoot", __LINE__, ""))

// bool is_alien_above(void)
#define is_alien_above() (strcmp(exec_interop("is_alien_above", __LINE__, ""), "true") == 0)
