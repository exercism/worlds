#include "maze.h"

static void walk(int steps)
{
   for (int i = 0; i < steps; i++) {
      move();
   }
}

int main(void)
{
   walk(2);
   turn_left();
   walk(2);
   turn_left();
   walk(2);
   turn_right();
   walk(2);
   turn_right();
   walk(6);
   turn_left();
   walk(2);
   return 0;
}
