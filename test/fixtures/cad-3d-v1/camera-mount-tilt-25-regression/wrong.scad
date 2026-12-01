// drone:camera-mount-tilt-25-regression:wrong-angle
$fn = 64;
h_rear = 3 + 24 * tan(30);
difference() {
  rotate([90, 0, 90])
    linear_extrude(height = 28, center = true)
      polygon([[-12, 0], [12, 0], [12, h_rear], [-12, 3]]);
  for (x = [-10, 10])
    translate([x, -6, -1]) cylinder(h = h_rear + 2, d = 2.2);
}
