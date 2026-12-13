// drone:fc-stack-plate-305-regression:reference
$fn = 64;
difference() {
  translate([-18.5, -18.5, 0]) cube([37, 37, 3]);
  for (x = [-15.25, 15.25], y = [-15.25, 15.25])
    translate([x, y, -1]) cylinder(h = 5, d = 3.2);
}
