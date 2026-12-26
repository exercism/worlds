#include "space_invaders.h"

int main(void)
{
   while (true) {
      while (is_alien_above()) {
         shoot();
      }
      move_right();
   }
}
