// aero:aero-rib-naca2412-regression:wrong-spar
$fn = 64;
chord = 200;
m = 0.02;
p = 0.4;
t = 0.12;
function yt(x) = 5 * t * (0.2969 * sqrt(x) - 0.1260 * x - 0.3516 * pow(x, 2) + 0.2843 * pow(x, 3) - 0.1036 * pow(x, 4));
function yc(x) = x < p ? (m / (p * p)) * (2 * p * x - x * x) : (m / pow(1 - p, 2)) * (1 - 2 * p + 2 * p * x - x * x);
function dyc(x) = x < p ? (2 * m / (p * p)) * (p - x) : (2 * m / pow(1 - p, 2)) * (p - x);
n = 40;
upper = [for (i = [0:n]) let(x = 0.5 * (1 - cos(180 * i / n)), th = atan(dyc(x))) [(x - yt(x) * sin(th)) * chord, (yc(x) + yt(x) * cos(th)) * chord]];
lower = [for (i = [n-1:-1:1]) let(x = 0.5 * (1 - cos(180 * i / n)), th = atan(dyc(x))) [(x + yt(x) * sin(th)) * chord, (yc(x) - yt(x) * cos(th)) * chord]];
difference() {
  linear_extrude(height = 3) polygon(concat(upper, lower));
  translate([0.33 * chord, yc(0.33) * chord, -1]) cylinder(h = 5, d = 12);
  translate([0.60 * chord, yc(0.60) * chord, -1]) cylinder(h = 5, d = 10);
}
