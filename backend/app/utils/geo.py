from geoalchemy2.elements import WKTElement


def point_wkt(longitude: float, latitude: float) -> WKTElement:
    return WKTElement(f"POINT({longitude} {latitude})", srid=4326)

