// aero:aero-rib-naca0012-regression:wrong-spar
$fn = 64;
chord = 180;
t = 0.12;
function yt(x) = 5 * t * (0.2969 * sqrt(x) - 0.1260 * x - 0.3516 * pow(x, 2) + 0.2843 * pow(x, 3) - 0.1036 * pow(x, 4));
n = 40;
upper = [for (i = [0:n]) let(x = 0.5 * (1 - cos(180 * i / n))) [x * chord, yt(x) * chord]];
lower = [for (i = [n-1:-1:1]) let(x = 0.5 * (1 - cos(180 * i / n))) [x * chord, -yt(x) * chord]];
difference() {
  linear_extrude(height = 3) polygon(concat(upper, lower));
  translate([0.33 * chord, 0, -1]) cylinder(h = 5, d = 10);
  translate([0.60 * chord, 0, -1]) cylinder(h = 5, d = 8);
}
