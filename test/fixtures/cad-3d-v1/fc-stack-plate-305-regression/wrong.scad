// drone:fc-stack-plate-305-regression:hole-offset
$fn = 64;
difference() {
  translate([-18.5, -18.5, 0]) cube([37, 37, 3]);
  translate([-14.75, 15.25, -1]) cylinder(h = 5, d = 3.2);
  translate([15.25, 15.25, -1]) cylinder(h = 5, d = 3.2);
  translate([-15.25, -15.25, -1]) cylinder(h = 5, d = 3.2);
  translate([15.25, -15.25, -1]) cylinder(h = 5, d = 3.2);
}
