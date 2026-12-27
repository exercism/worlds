[
	Maze canTurnLeft
		ifTrue: [ Maze turnLeft ]
		ifFalse: [
			"With the way ahead free, keep going straight."
			Maze canMove ifFalse: [
				Maze canTurnRight
					ifTrue: [ Maze turnRight ]
					ifFalse: [ 2 timesRepeat: [ Maze turnLeft ] ] ] ].
	Maze move ] repeat.
