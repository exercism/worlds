"
My class-side methods are the functions of the world.
"
Class {
	#name : #Maze,
	#superclass : #Object,
	#category : #Maze
}

{ #category : #functions }
Maze class >> move [
	"Moves the character one cell forward."

	Interop exec: 'move'
]

{ #category : #functions }
Maze class >> turnLeft [
	"Turns the character 90 degrees to its left."

	Interop exec: 'turn_left'
]

{ #category : #functions }
Maze class >> turnRight [
	"Turns the character 90 degrees to its right."

	Interop exec: 'turn_right'
]

{ #category : #functions }
Maze class >> canMove [
	"Says whether the cell ahead of the character is free."

	^ (Interop exec: 'can_move') = 'true'
]

{ #category : #functions }
Maze class >> canTurnLeft [
	"Says whether the cell to the character's left is free."

	^ (Interop exec: 'can_turn_left') = 'true'
]

{ #category : #functions }
Maze class >> canTurnRight [
	"Says whether the cell to the character's right is free."

	^ (Interop exec: 'can_turn_right') = 'true'
]
