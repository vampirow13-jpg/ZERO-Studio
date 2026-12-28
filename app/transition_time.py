def phase(expr,curve=None):
    # Same easing as studio_joins.js. Register 9 is local to each GEQ plane.
    # Only fixed expressions reach FFmpeg, including for imported projects.
    y='ld(9)*(.5+ld(9)*(1.5-ld(9)))'
    if curve=='linear':y='ld(9)'
    elif curve=='smooth':y='ld(9)*ld(9)*(3-2*ld(9))'
    elif curve=='accel':y='ld(9)*ld(9)'
    elif curve=='decel':y='ld(9)*(2-ld(9))'
    return f'(st(9,{expr});{y})'
