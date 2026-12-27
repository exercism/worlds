"
My class-side methods are the functions of the world.
"
Class {
	#name : #SpaceInvaders,
	#superclass : #Object,
	#category : #SpaceInvaders
}

{ #category : #functions }
SpaceInvaders class >> moveLeft [
	"Moves the laser cannon one position to the left."

	Interop exec: 'move_left'
]

{ #category : #functions }
SpaceInvaders class >> moveRight [
	"Moves the laser cannon one position to the right."

	Interop exec: 'move_right'
]

{ #category : #functions }
SpaceInvaders class >> shoot [
	"Fires the laser upwards."

	Interop exec: 'shoot'
]

{ #category : #functions }
SpaceInvaders class >> isAlienAbove [
	"Says whether an alien is above the laser cannon."

	^ (Interop exec: 'is_alien_above') = 'true'
]
