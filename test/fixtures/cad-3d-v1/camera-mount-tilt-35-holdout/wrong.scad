// drone:camera-mount-tilt-35-holdout:wrong-angle
$fn = 64;
h_rear = 3 + 22 * tan(28);
difference() {
  rotate([90, 0, 90])
    linear_extrude(height = 26, center = true)
      polygon([[-11, 0], [11, 0], [11, h_rear], [-11, 3]]);
  for (x = [-9, 9])
    translate([x, -5.5, -1]) cylinder(h = h_rear + 2, d = 2.2);
}
