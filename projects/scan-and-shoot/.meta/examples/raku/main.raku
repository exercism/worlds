use SpaceInvaders;

loop {
    while is-alien-above() {
        shoot;
    }
    move-right;
}
