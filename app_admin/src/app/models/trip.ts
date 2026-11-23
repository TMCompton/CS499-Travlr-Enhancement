export interface Trip {
    _id: string, // Internal primary key in MongoDB
    code: string,
    name: string,
    length: string,
    start: Date,
    resort: string,
    perPerson: string,
    pricePerPerson?: number,
    rating?: number,
    durationNights?: number,
    relevanceScore?: number,
    image: string,
    description: string
}

export interface TripSearchResponse {
    trips: Trip[];
    pagination: {
        page: number;
        pageSize: number;
        total: number;
        totalPages: number;
    };
}
