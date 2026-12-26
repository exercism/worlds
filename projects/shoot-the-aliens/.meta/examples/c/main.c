#include "space_invaders.h"

int main(void)
{
   int steps[] = { 1, 2, 3, 3 };

   for (int i = 0; i < 4; i++) {
      for (int j = 0; j < steps[i]; j++) {
         move_right();
      }
      shoot();
   }
   return 0;
}
