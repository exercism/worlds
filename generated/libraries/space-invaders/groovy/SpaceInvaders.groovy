import groovy.transform.CompileStatic

@CompileStatic
final class SpaceInvaders {

    // Moves the laser cannon one position to the left.
    static void moveLeft() {
        Interop.exec('move_left')
    }

    // Moves the laser cannon one position to the right.
    static void moveRight() {
        Interop.exec('move_right')
    }

    // Fires the laser upwards.
    static void shoot() {
        Interop.exec('shoot')
    }

    // Says whether an alien is above the laser cannon.
    static boolean isAlienAbove() {
        Interop.exec('is_alien_above') == 'true'
    }
}
