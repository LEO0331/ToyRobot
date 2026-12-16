---- MODULE ToyRobot ----
EXTENDS Integers, FiniteSets
Coordinates == 0..5
Directions == 0..3
Unplaced == [placed |-> FALSE, x |-> 0, y |-> 0, d |-> 0]
Placed == [placed: {TRUE}, x: Coordinates, y: Coordinates, d: Directions]
RobotStates == {Unplaced} \cup Placed
VARIABLE robot
vars == <<robot>>
Init == robot = Unplaced
Place(x, y, d) == robot' = [placed |-> TRUE, x |-> x, y |-> y, d |-> d]
DX(d) == CASE d = 1 -> 1 [] d = 3 -> -1 [] OTHER -> 0
DY(d) == CASE d = 0 -> 1 [] d = 2 -> -1 [] OTHER -> 0
Move ==
  LET nx == robot.x + DX(robot.d)
      ny == robot.y + DY(robot.d)
  IN IF robot.placed /\ nx \in Coordinates /\ ny \in Coordinates
     THEN robot' = [robot EXCEPT !.x = nx, !.y = ny]
     ELSE UNCHANGED robot
Turn(delta) ==
  IF robot.placed
  THEN robot' = [robot EXCEPT !.d = (robot.d + delta) % 4]
  ELSE UNCHANGED robot
Report == UNCHANGED robot
Reject == UNCHANGED robot
Next ==
  \/ \E x, y \in Coordinates, d \in Directions: Place(x, y, d)
  \/ Move
  \/ Turn(1)
  \/ Turn(3)
  \/ Report
  \/ Reject
Spec == Init /\ [][Next]_vars
TypeOK == robot \in RobotStates
NoFall == robot.placed => robot.x \in Coordinates /\ robot.y \in Coordinates
DirectionSafety == robot.placed => robot.d \in Directions
PlacementSafety == [][robot.placed => robot'.placed]_vars
StateSpaceSize == Cardinality(RobotStates) = 145
====
