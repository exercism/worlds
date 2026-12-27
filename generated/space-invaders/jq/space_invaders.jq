# Include this file to call the world's functions.
# A function that does something gives back its input, so calls join with a pipe: move | turn_left.
# A function that asks a question gives true or false.
# Each function has a twin that ends in "_at" and takes the line of the call.
# The build writes the twin in place of each call in your code, so every call carries its line.

import "interop" as Interop;

def move_left_at($line): Interop::exec("move_left"; $line; []) as $reply | .;

# Moves the laser cannon one position to the left.
def move_left: move_left_at(0);

def move_right_at($line): Interop::exec("move_right"; $line; []) as $reply | .;

# Moves the laser cannon one position to the right.
def move_right: move_right_at(0);

def shoot_at($line): Interop::exec("shoot"; $line; []) as $reply | .;

# Fires the laser upwards.
def shoot: shoot_at(0);

def is_alien_above_at($line): Interop::exec("is_alien_above"; $line; []) == "true";

# Says whether an alien is above the laser cannon.
def is_alien_above: is_alien_above_at(0);
