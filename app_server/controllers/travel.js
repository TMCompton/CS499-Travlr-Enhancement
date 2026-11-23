const tripsEndpoint = "http://localhost:3000/api/trips";
const options = {
    method: "GET",
    headers: {
        Accept: "application/json",
    },
};
//var fs = require("fs");
//var trips = JSON.parse(fs.readFileSync("./data/trips.json", "utf8"));

const travel = async function (req, res, next) {
    const apiUrl = new URL(tripsEndpoint);
    const pageParams = new URLSearchParams();
    ['keyword', 'q', 'maxPrice', 'minRating', 'preferredDuration', 'duration', 'sort', 'page', 'pageSize']
        .forEach(name => {
            if (req.query[name] !== undefined && req.query[name] !== '') {
                apiUrl.searchParams.set(name, req.query[name]);
                if (name !== 'page') pageParams.set(name, req.query[name]);
            }
        });

    await fetch(apiUrl, options)
    .then(res => res.json())
    .then(json => {
        let message = null;
        let trips;
        let pagination = null;
        if (json instanceof Array) {
            trips = json;
            pagination = null;
        } else if (json && json.trips instanceof Array) {
            trips = json.trips;
            pagination = json.pagination;
        } else {
            message = "API lookup error";
            trips = [];
        }
        if (!trips.length && !message) {
            message = "No trips match the selected criteria.";
        }
        res.render("travel", {
            title: "Travlr Getaways",
            trips,
            message,
            pagination,
            keyword: req.query.keyword || req.query.q || '',
            maxPrice: req.query.maxPrice || '',
            minRating: req.query.minRating || '',
            preferredDuration: req.query.preferredDuration || req.query.duration || '',
            sort: req.query.sort || 'name',
            sortName: (req.query.sort || 'name') === 'name',
            sortNameDescending: req.query.sort === '-name',
            sortPrice: req.query.sort === 'price',
            sortPriceDescending: req.query.sort === '-price',
            sortRating: req.query.sort === 'rating',
            sortRatingDescending: req.query.sort === '-rating',
            sortRelevance: req.query.sort === 'relevance',
            sortRelevanceAscending: req.query.sort === '-relevance',
            hasPreviousPage: Boolean(pagination && pagination.page > 1),
            previousPage: pagination ? pagination.page - 1 : 1,
            previousUrl: pagination && pagination.page > 1
                ? `/travel?${new URLSearchParams([...pageParams, ['page', String(pagination.page - 1)]]).toString()}`
                : null,
            hasNextPage: Boolean(pagination && pagination.page < pagination.totalPages),
            nextPage: pagination ? pagination.page + 1 : 1,
            nextUrl: pagination && pagination.page < pagination.totalPages
                ? `/travel?${new URLSearchParams([...pageParams, ['page', String(pagination.page + 1)]]).toString()}`
                : null
        });
    })
    .catch((err) => res.status(500).send(err.message));
};

module.exports = {
    travel,
};